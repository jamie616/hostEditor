package main

import (
	"fmt"
	"log"
	"os"
	"runtime"
	"strings"
	"sync"

	"github.com/egoist/mygo"
	"hosteditor/elevate"
	"hosteditor/hosts"
)

// AppState represents the current hosts file state and privilege status.
type AppState struct {
	OS              string        `json:"os"`
	Arch            string        `json:"arch"`
	Path            string        `json:"path"`
	CanWrite        bool          `json:"canWrite"`
	ElevationError  string        `json:"elevationError,omitempty"`
	CustomEntries   []hosts.Entry `json:"customEntries"`
	SystemEntries   []hosts.Entry `json:"systemEntries"`
	ExternalEntries []hosts.Entry `json:"externalEntries"`
}

// SaveResult returns the updated state or structured duplicate-domain details.
type SaveResult struct {
	OK               bool     `json:"ok"`
	State            AppState `json:"state"`
	DuplicateIDs     []string `json:"duplicateIds,omitempty"`
	DuplicateDomains []string `json:"duplicateDomains,omitempty"`
	Error            string   `json:"error,omitempty"`
}

// StateChanged is emitted to the frontend whenever elevation or hosts state changes in the background.
var StateChanged = mygo.NewEvent[AppState]("stateChanged")

// HostService is bound to the frontend via `mygo generate`.
type HostService struct {
	mu         sync.Mutex
	elevateMgr *elevate.Manager
	lastErr    string
}

func newHostService(mgr *elevate.Manager) *HostService {
	return &HostService{elevateMgr: mgr}
}

func (s *HostService) loadLocked() (AppState, string, error) {
	path := hosts.GetHostsPath()
	rawBytes, err := os.ReadFile(path)
	if err != nil {
		return AppState{
			OS:              runtime.GOOS,
			Arch:            runtime.GOARCH,
			Path:            path,
			CanWrite:        s.elevateMgr.IsElevated(path),
			CustomEntries:   []hosts.Entry{},
			SystemEntries:   []hosts.Entry{},
			ExternalEntries: []hosts.Entry{},
		}, "", fmt.Errorf("failed to read %s: %w", path, err)
	}

	raw := string(rawBytes)
	parsed := hosts.ParseContent(raw)
	if parsed.ManagedEntries == nil {
		parsed.ManagedEntries = []hosts.Entry{}
	}
	if parsed.SystemEntries == nil {
		parsed.SystemEntries = []hosts.Entry{}
	}
	if parsed.ExternalEntries == nil {
		parsed.ExternalEntries = []hosts.Entry{}
	}

	return AppState{
		OS:              runtime.GOOS,
		Arch:            runtime.GOARCH,
		Path:            path,
		CanWrite:        s.elevateMgr.IsElevated(path),
		ElevationError:  s.lastErr,
		CustomEntries:   parsed.ManagedEntries,
		SystemEntries:   parsed.SystemEntries,
		ExternalEntries: parsed.ExternalEntries,
	}, raw, nil
}

func (s *HostService) saveLocked(raw string, entries []hosts.Entry) (AppState, error) {
	path := hosts.GetHostsPath()
	updatedRaw := hosts.SerializeHosts(raw, entries)
	if err := s.elevateMgr.WriteHosts(path, updatedRaw); err != nil {
		return AppState{}, err
	}
	state, _, err := s.loadLocked()
	return state, err
}

// Load reads the system hosts file and returns parsed managed, system, and external entries.
func (s *HostService) Load() (AppState, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	state, _, err := s.loadLocked()
	return state, err
}

// RequestElevation prompts the OS for elevated privileges to edit the hosts file.
func (s *HostService) RequestElevation() (AppState, error) {
	path := hosts.GetHostsPath()
	err := s.elevateMgr.RequestElevation(path)

	s.mu.Lock()
	defer s.mu.Unlock()
	if err != nil {
		s.lastErr = err.Error()
	} else {
		s.lastErr = ""
	}
	state, _, loadErr := s.loadLocked()
	if loadErr != nil {
		return state, loadErr
	}
	return state, err
}

// ParseBatch parses multi-line host text for real-time preview before importing.
func (s *HostService) ParseBatch(raw string) []hosts.ParsePreviewItem {
	items := hosts.ParseBatchInput(raw)
	if items == nil {
		return []hosts.ParsePreviewItem{}
	}
	return items
}

// AddSingle adds a single IP -> domain host entry via the form, checking for duplicate domains.
func (s *HostService) AddSingle(ip, domain, comment string) (SaveResult, error) {
	ip = strings.TrimSpace(ip)
	domain = strings.TrimSpace(domain)
	comment = strings.TrimSpace(comment)

	if !hosts.IsValidIP(ip) {
		return SaveResult{}, fmt.Errorf("IP 地址格式无效: %q", ip)
	}
	if !hosts.IsValidDomain(domain) {
		return SaveResult{}, fmt.Errorf("域名格式无效: %q", domain)
	}

	s.mu.Lock()
	defer s.mu.Unlock()

	state, raw, err := s.loadLocked()
	if err != nil {
		return SaveResult{}, err
	}

	dupIDs := hosts.FindDuplicateIDs(state.CustomEntries, domain, "")

	entries := append(state.CustomEntries, hosts.Entry{
		ID:      fmt.Sprintf("new-%d", len(state.CustomEntries)+1),
		IP:      ip,
		Domain:  domain,
		Comment: comment,
		Enabled: true,
	})

	newState, err := s.saveLocked(raw, entries)
	if err != nil {
		return SaveResult{}, err
	}
	res := SaveResult{OK: true, State: newState}
	if len(dupIDs) > 0 {
		res.DuplicateIDs = hosts.FindDuplicateIDs(newState.CustomEntries, domain, "")
		res.DuplicateDomains = []string{domain}
	}
	return res, nil
}

// AddBatch parses multi-line host text and adds all valid entries if no duplicate domains exist.
func (s *HostService) AddBatch(rawInput string) (SaveResult, error) {
	items := hosts.ParseBatchInput(rawInput)
	var validItems []hosts.ParsePreviewItem
	for _, it := range items {
		if it.Valid {
			validItems = append(validItems, it)
		}
	}
	if len(validItems) == 0 {
		return SaveResult{}, fmt.Errorf("未解析到有效的 Host 配置")
	}

	s.mu.Lock()
	defer s.mu.Unlock()

	state, raw, err := s.loadLocked()
	if err != nil {
		return SaveResult{}, err
	}

	_, dupDomains := hosts.FindBatchDuplicates(state.CustomEntries, validItems)

	entries := state.CustomEntries
	for i, it := range validItems {
		entries = append(entries, hosts.Entry{
			ID:      fmt.Sprintf("batch-%d-%d", len(entries), i),
			IP:      it.IP,
			Domain:  it.Domain,
			Comment: it.Comment,
			Enabled: it.Enabled,
		})
	}

	newState, err := s.saveLocked(raw, entries)
	if err != nil {
		return SaveResult{}, err
	}
	res := SaveResult{OK: true, State: newState}
	if len(dupDomains) > 0 {
		res.DuplicateDomains = dupDomains
		seenID := make(map[string]bool)
		for _, dom := range dupDomains {
			for _, id := range hosts.FindDuplicateIDs(newState.CustomEntries, dom, "") {
				if !seenID[id] {
					seenID[id] = true
					res.DuplicateIDs = append(res.DuplicateIDs, id)
				}
			}
		}
	}
	return res, nil
}

// ToggleEntry enables or disables a managed host entry by ID.
func (s *HostService) ToggleEntry(id string, enabled bool) (AppState, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	state, raw, err := s.loadLocked()
	if err != nil {
		return AppState{}, err
	}

	found := false
	for i := range state.CustomEntries {
		if state.CustomEntries[i].ID == id {
			state.CustomEntries[i].Enabled = enabled
			found = true
			break
		}
	}
	if !found {
		return AppState{}, fmt.Errorf("entry %q not found", id)
	}

	return s.saveLocked(raw, state.CustomEntries)
}

// ToggleAll enables or disables all managed host entries.
func (s *HostService) ToggleAll(enabled bool) (AppState, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	state, raw, err := s.loadLocked()
	if err != nil {
		return AppState{}, err
	}

	for i := range state.CustomEntries {
		state.CustomEntries[i].Enabled = enabled
	}

	return s.saveLocked(raw, state.CustomEntries)
}

// UpdateEntry edits an existing managed host entry's IP, domain, and comment, checking for duplicates.
func (s *HostService) UpdateEntry(id, ip, domain, comment string) (SaveResult, error) {
	ip = strings.TrimSpace(ip)
	domain = strings.TrimSpace(domain)
	comment = strings.TrimSpace(comment)

	if !hosts.IsValidIP(ip) {
		return SaveResult{}, fmt.Errorf("IP 地址格式无效: %q", ip)
	}
	if !hosts.IsValidDomain(domain) {
		return SaveResult{}, fmt.Errorf("域名格式无效: %q", domain)
	}

	s.mu.Lock()
	defer s.mu.Unlock()

	state, raw, err := s.loadLocked()
	if err != nil {
		return SaveResult{}, err
	}

	dupIDs := hosts.FindDuplicateIDs(state.CustomEntries, domain, id)

	found := false
	for i := range state.CustomEntries {
		if state.CustomEntries[i].ID == id {
			state.CustomEntries[i].IP = ip
			state.CustomEntries[i].Domain = domain
			state.CustomEntries[i].Comment = comment
			found = true
			break
		}
	}
	if !found {
		return SaveResult{}, fmt.Errorf("entry %q not found", id)
	}

	newState, err := s.saveLocked(raw, state.CustomEntries)
	if err != nil {
		return SaveResult{}, err
	}
	res := SaveResult{OK: true, State: newState}
	if len(dupIDs) > 0 {
		res.DuplicateIDs = hosts.FindDuplicateIDs(newState.CustomEntries, domain, "")
		res.DuplicateDomains = []string{domain}
	}
	return res, nil
}

// DeleteEntry removes a managed host entry by ID.
func (s *HostService) DeleteEntry(id string) (AppState, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	state, raw, err := s.loadLocked()
	if err != nil {
		return AppState{}, err
	}

	filtered := make([]hosts.Entry, 0, len(state.CustomEntries))
	found := false
	for _, e := range state.CustomEntries {
		if e.ID == id {
			found = true
			continue
		}
		filtered = append(filtered, e)
	}
	if !found {
		return AppState{}, fmt.Errorf("entry %q not found", id)
	}

	return s.saveLocked(raw, filtered)
}

// ReorderEntries updates the order of managed host entries according to the provided ID list.
func (s *HostService) ReorderEntries(ids []string) (AppState, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	state, raw, err := s.loadLocked()
	if err != nil {
		return AppState{}, err
	}

	byID := make(map[string]hosts.Entry, len(state.CustomEntries))
	for _, e := range state.CustomEntries {
		byID[e.ID] = e
	}

	reordered := make([]hosts.Entry, 0, len(state.CustomEntries))
	used := make(map[string]bool, len(state.CustomEntries))
	for _, id := range ids {
		if entry, ok := byID[id]; ok && !used[id] {
			reordered = append(reordered, entry)
			used[id] = true
		}
	}
	for _, e := range state.CustomEntries {
		if !used[e.ID] {
			reordered = append(reordered, e)
		}
	}

	unchanged := len(reordered) == len(state.CustomEntries)
	if unchanged {
		for i := range reordered {
			if reordered[i].ID != state.CustomEntries[i].ID {
				unchanged = false
				break
			}
		}
	}
	if unchanged {
		return state, nil
	}

	return s.saveLocked(raw, reordered)
}

func main() {
	if len(os.Args) > 1 && os.Args[1] == elevate.HelperFlag {
		elevate.RunHelper()
		return
	}

	elevateMgr := elevate.NewManager()
	defer elevateMgr.Close()

	if runtime.GOOS == "windows" {
		_ = elevateMgr.RequestElevation(hosts.GetHostsPath())
	}

	svc := newHostService(elevateMgr)
	mygo.Bind(svc)

	mygo.App.WhenReady(func() {
		win := mygo.NewWindow(mygo.WindowOptions{
			Title:           "host编辑器",
			Width:           1040,
			Height:          700,
			MinWidth:        640,
			MinHeight:       460,
			BackgroundColor: "light-dark(#f5f7fa, #0d1117)",
			StateKey:        "main",
			URL:             "/",
		})

		if runtime.GOOS != "windows" {
			go func() {
				if !elevateMgr.IsElevated(hosts.GetHostsPath()) {
					_, _ = svc.RequestElevation()
					if state, err := svc.Load(); err == nil {
						_ = StateChanged.Emit(win, state)
					}
				}
			}()
		}
	})

	if err := mygo.App.Run(); err != nil {
		log.Fatal(err)
	}
}
