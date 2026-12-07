package hosts

import (
	"fmt"
	"net"
	"os"
	"path/filepath"
	"runtime"
	"strings"
)

// Entry represents a single IP-to-domain mapping in the hosts file.
type Entry struct {
	ID         string `json:"id"`
	IP         string `json:"ip"`
	Domain     string `json:"domain"`
	Comment    string `json:"comment"`
	Enabled    bool   `json:"enabled"`
	IsSystem   bool   `json:"isSystem"`
	IsExternal bool   `json:"isExternal"`
}

// ParsePreviewItem represents one parsed line from multi-line text input.
type ParsePreviewItem struct {
	Line    int    `json:"line"`
	Raw     string `json:"raw"`
	IP      string `json:"ip"`
	Domain  string `json:"domain"`
	Comment string `json:"comment"`
	Enabled bool   `json:"enabled"`
	Valid   bool   `json:"valid"`
	Error   string `json:"error,omitempty"`
}

// ParsedFile holds the separated sections of a hosts file.
type ParsedFile struct {
	ManagedEntries  []Entry
	SystemEntries   []Entry
	ExternalEntries []Entry
}

const (
	MarkerStart       = "# >>> HostEditor Managed Start >>>"
	MarkerEnd         = "# <<< HostEditor Managed End <<<"
	legacyMarkerStart = "# >>> HostEditor"
	legacyMarkerEnd   = "# <<< HostEditor"
)

func isStartMarker(trimmed string) bool {
	return trimmed == MarkerStart || trimmed == legacyMarkerStart
}

func isEndMarker(trimmed string) bool {
	return trimmed == MarkerEnd || trimmed == legacyMarkerEnd
}

// GetHostsPath returns the OS-specific path to the hosts file.
func GetHostsPath() string {
	switch runtime.GOOS {
	case "windows":
		sysRoot := os.Getenv("SystemRoot")
		if sysRoot == "" {
			sysRoot = `C:\Windows`
		}
		return filepath.Join(sysRoot, "System32", "drivers", "etc", "hosts")
	default:
		return "/etc/hosts"
	}
}

// IsValidIP checks whether s is a valid IPv4 or IPv6 address (with optional zone ID).
func IsValidIP(s string) bool {
	if s == "" {
		return false
	}
	if idx := strings.IndexByte(s, '%'); idx != -1 {
		s = s[:idx]
	}
	return net.ParseIP(s) != nil
}

// IsValidDomain checks whether s is a valid hostname/domain.
func IsValidDomain(s string) bool {
	if len(s) == 0 || len(s) > 253 {
		return false
	}
	if strings.ContainsAny(s, " \t\r\n/#") {
		return false
	}
	for _, r := range s {
		isAlphaNum := (r >= 'a' && r <= 'z') || (r >= 'A' && r <= 'Z') || (r >= '0' && r <= '9')
		if !isAlphaNum && r != '.' && r != '-' && r != '_' {
			return false
		}
	}
	return true
}

// isBuiltInSystemEntry determines whether an IP+domains combination is a standard
// OS-provided hosts entry that should be automatically hidden/protected.
func isBuiltInSystemEntry(ip string, domains []string) bool {
	if len(domains) == 0 {
		return false
	}
	lowerIP := strings.ToLower(ip)
	allBuiltInDomains := func(allowed ...string) bool {
		set := make(map[string]struct{}, len(allowed))
		for _, a := range allowed {
			set[a] = struct{}{}
		}
		for _, d := range domains {
			if _, ok := set[strings.ToLower(d)]; !ok {
				return false
			}
		}
		return true
	}

	switch {
	case lowerIP == "127.0.0.1":
		return allBuiltInDomains("localhost", "localhost.localdomain", "localhost4", "localhost4.localdomain4", "local")
	case lowerIP == "127.0.1.1":
		return true
	case lowerIP == "::1":
		return allBuiltInDomains("localhost", "localhost.localdomain", "localhost6", "localhost6.localdomain6", "ip6-localhost", "ip6-loopback")
	case lowerIP == "255.255.255.255":
		return allBuiltInDomains("broadcasthost")
	case strings.HasPrefix(lowerIP, "fe80::1%"):
		return allBuiltInDomains("localhost")
	case lowerIP == "ff02::1", lowerIP == "ff02::2", lowerIP == "ff02::3":
		return allBuiltInDomains("ip6-allnodes", "ip6-allrouters", "ip6-allhosts")
	case lowerIP == "fe00::0" || lowerIP == "ff00::0":
		return allBuiltInDomains("ip6-localnet", "ip6-mcastprefix")
	default:
		return false
	}
}

// parseHostLine attempts to parse a single hosts line (active or commented-out).
// Returns (ip, domains, comment, enabled, ok).
func parseHostLine(line string) (string, []string, string, bool, bool) {
	trimmed := strings.TrimSpace(line)
	if trimmed == "" {
		return "", nil, "", false, false
	}

	enabled := true
	body := trimmed
	if strings.HasPrefix(trimmed, "#") {
		enabled = false
		body = strings.TrimSpace(strings.TrimPrefix(trimmed, "#"))
		for strings.HasPrefix(body, "#") {
			body = strings.TrimSpace(strings.TrimPrefix(body, "#"))
		}
		if body == "" {
			return "", nil, "", false, false
		}
	}

	var inlineComment string
	if idx := strings.IndexByte(body, '#'); idx != -1 {
		inlineComment = strings.TrimSpace(body[idx+1:])
		body = strings.TrimSpace(body[:idx])
	}

	fields := strings.Fields(body)
	if len(fields) < 2 {
		return "", nil, "", false, false
	}

	ip := fields[0]
	if !IsValidIP(ip) {
		return "", nil, "", false, false
	}

	var domains []string
	for _, d := range fields[1:] {
		if !IsValidDomain(d) {
			return "", nil, "", false, false
		}
		domains = append(domains, d)
	}
	if len(domains) == 0 {
		return "", nil, "", false, false
	}

	return ip, domains, inlineComment, enabled, true
}

// ParseContent parses raw hosts file text into managed (inside HostEditor markers),
// system built-in, and external/manual entries (outside HostEditor markers).
func ParseContent(raw string) ParsedFile {
	normalized := strings.ReplaceAll(raw, "\r\n", "\n")
	rawLines := strings.Split(normalized, "\n")

	var result ParsedFile
	inManaged := false
	idCounter := 0
	nextID := func(prefix string) string {
		idCounter++
		return fmt.Sprintf("%s-%d", prefix, idCounter)
	}

	for _, rl := range rawLines {
		trimmed := strings.TrimSpace(rl)
		if isStartMarker(trimmed) {
			inManaged = true
			continue
		}
		if isEndMarker(trimmed) {
			inManaged = false
			continue
		}
		if trimmed == "" {
			continue
		}

		ip, domains, comment, enabled, ok := parseHostLine(rl)
		if !ok {
			continue
		}

		if inManaged {
			for _, dom := range domains {
				result.ManagedEntries = append(result.ManagedEntries, Entry{
					ID:      nextID("m"),
					IP:      ip,
					Domain:  dom,
					Comment: comment,
					Enabled: enabled,
				})
			}
			continue
		}

		sys := isBuiltInSystemEntry(ip, domains)
		for _, dom := range domains {
			e := Entry{
				ID:         nextID("ext"),
				IP:         ip,
				Domain:     dom,
				Comment:    comment,
				Enabled:    enabled,
				IsSystem:   sys,
				IsExternal: !sys,
			}
			if sys {
				result.SystemEntries = append(result.SystemEntries, e)
			} else {
				result.ExternalEntries = append(result.ExternalEntries, e)
			}
		}
	}

	return result
}

// ParseBatchInput parses multi-line user input (e.g., "10.20.21.220 iup11-dm.dev.iup")
// and returns a preview item for every non-empty, non-pure-comment line.
func ParseBatchInput(raw string) []ParsePreviewItem {
	normalized := strings.ReplaceAll(raw, "\r\n", "\n")
	rawLines := strings.Split(normalized, "\n")
	var items []ParsePreviewItem

	for idx, rl := range rawLines {
		lineNum := idx + 1
		trimmed := strings.TrimSpace(rl)
		if trimmed == "" {
			continue
		}

		ip, domains, comment, enabled, ok := parseHostLine(trimmed)
		if !ok {
			if strings.HasPrefix(trimmed, "#") {
				body := strings.TrimSpace(strings.TrimLeft(trimmed, "#"))
				if body == "" {
					continue
				}
				fields := strings.Fields(body)
				if len(fields) == 0 || (!strings.Contains(fields[0], ".") && !strings.Contains(fields[0], ":")) {
					continue
				}
			}
			items = append(items, ParsePreviewItem{
				Line:  lineNum,
				Raw:   trimmed,
				Valid: false,
				Error: "Invalid format: expected '<IP> <domain>'",
			})
			continue
		}

		for _, dom := range domains {
			items = append(items, ParsePreviewItem{
				Line:    lineNum,
				Raw:     trimmed,
				IP:      ip,
				Domain:  dom,
				Comment: comment,
				Enabled: enabled,
				Valid:   true,
			})
		}
	}
	return items
}

// FindDuplicateIDs returns the IDs of entries in existing whose Domain matches targetDomain
// (case-insensitive), excluding excludeID.
func FindDuplicateIDs(existing []Entry, targetDomain, excludeID string) []string {
	var ids []string
	for _, e := range existing {
		if excludeID != "" && e.ID == excludeID {
			continue
		}
		if strings.EqualFold(e.Domain, targetDomain) {
			ids = append(ids, e.ID)
		}
	}
	return ids
}

// FindBatchDuplicates checks batch items against existing entries and within the batch itself.
// Returns matching existing entry IDs and a deduplicated list of conflicting domain names.
func FindBatchDuplicates(existing []Entry, items []ParsePreviewItem) ([]string, []string) {
	existingByDomain := make(map[string][]string, len(existing))
	for _, e := range existing {
		key := strings.ToLower(e.Domain)
		existingByDomain[key] = append(existingByDomain[key], e.ID)
	}

	seenInBatch := make(map[string]bool)
	dupIDSet := make(map[string]bool)
	var dupIDs []string
	dupDomSet := make(map[string]bool)
	var dupDomains []string

	addDupDom := func(d string) {
		low := strings.ToLower(d)
		if !dupDomSet[low] {
			dupDomSet[low] = true
			dupDomains = append(dupDomains, d)
		}
	}

	for _, it := range items {
		if !it.Valid {
			continue
		}
		key := strings.ToLower(it.Domain)
		if ids, exists := existingByDomain[key]; exists {
			addDupDom(it.Domain)
			for _, id := range ids {
				if !dupIDSet[id] {
					dupIDSet[id] = true
					dupIDs = append(dupIDs, id)
				}
			}
		}
		if seenInBatch[key] {
			addDupDom(it.Domain)
		}
		seenInBatch[key] = true
	}

	return dupIDs, dupDomains
}

func formatEntryLine(e Entry) string {
	var sb strings.Builder
	if !e.Enabled {
		sb.WriteString("# ")
	}
	sb.WriteString(e.IP)
	sb.WriteString("\t")
	sb.WriteString(e.Domain)
	if strings.TrimSpace(e.Comment) != "" {
		sb.WriteString(" # ")
		sb.WriteString(strings.TrimSpace(e.Comment))
	}
	return sb.String()
}

// SerializeHosts updates ONLY the HostEditor-managed section in originalRaw,
// leaving all system entries, other software entries, manual entries, and comments untouched.
func SerializeHosts(originalRaw string, managed []Entry) string {
	normalized := strings.ReplaceAll(originalRaw, "\r\n", "\n")
	rawLines := strings.Split(normalized, "\n")

	var out []string
	inManaged := false
	blockInserted := false

	appendManagedBlock := func() {
		if len(managed) == 0 {
			return
		}
		out = append(out, MarkerStart)
		for _, e := range managed {
			out = append(out, formatEntryLine(e))
		}
		out = append(out, MarkerEnd)
	}

	for _, rl := range rawLines {
		trimmed := strings.TrimSpace(rl)
		if isStartMarker(trimmed) {
			inManaged = true
			if !blockInserted {
				appendManagedBlock()
				blockInserted = true
			}
			continue
		}
		if isEndMarker(trimmed) {
			inManaged = false
			continue
		}
		if inManaged {
			// Replace old managed block contents in-place
			continue
		}
		out = append(out, rl)
	}

	// Trim trailing blank lines
	for len(out) > 0 && strings.TrimSpace(out[len(out)-1]) == "" {
		out = out[:len(out)-1]
	}

	if !blockInserted && len(managed) > 0 {
		if len(out) > 0 {
			out = append(out, "")
		}
		appendManagedBlock()
	}

	result := strings.Join(out, "\n")
	if result != "" && !strings.HasSuffix(result, "\n") {
		result += "\n"
	}
	return result
}
