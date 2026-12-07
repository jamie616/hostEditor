package hosts

import (
	"strings"
	"testing"
)

func TestParseContent_DedicatedMarkerAndExternalIsolation(t *testing.T) {
	sample := `# System header comment
127.0.0.1	localhost
::1		localhost ip6-localhost ip6-loopback

# Added by Docker Desktop
192.168.65.254	host.docker.internal

# >>> HostEditor Managed Start >>>
10.20.21.220	iup11-dm.dev.iup # dev server
# 192.168.1.50	staging.local
# <<< HostEditor Managed End <<<
`
	parsed := ParseContent(sample)

	if len(parsed.SystemEntries) != 4 {
		t.Fatalf("expected 4 system entries, got %d", len(parsed.SystemEntries))
	}
	if len(parsed.ExternalEntries) != 1 || parsed.ExternalEntries[0].Domain != "host.docker.internal" {
		t.Fatalf("expected 1 external entry (host.docker.internal), got %+v", parsed.ExternalEntries)
	}
	if len(parsed.ManagedEntries) != 2 {
		t.Fatalf("expected 2 managed entries, got %d: %+v", len(parsed.ManagedEntries), parsed.ManagedEntries)
	}
	if parsed.ManagedEntries[0].Domain != "iup11-dm.dev.iup" || !parsed.ManagedEntries[0].Enabled {
		t.Errorf("unexpected managed[0]: %+v", parsed.ManagedEntries[0])
	}
	if parsed.ManagedEntries[1].Domain != "staging.local" || parsed.ManagedEntries[1].Enabled {
		t.Errorf("unexpected managed[1]: %+v", parsed.ManagedEntries[1])
	}
}

func TestSerializeHosts_OnlyModifiesManagedBlock(t *testing.T) {
	original := `# System
127.0.0.1 localhost

# Manual or other app
192.168.65.254 host.docker.internal # keep intact

# >>> HostEditor Managed Start >>>
10.20.21.220	iup11-dm.dev.iup
# <<< HostEditor Managed End <<<
`
	parsed := ParseContent(original)
	parsed.ManagedEntries[0].Enabled = false
	parsed.ManagedEntries = append(parsed.ManagedEntries, Entry{
		ID:      "new-1",
		IP:      "10.20.21.221",
		Domain:  "api.dev.iup",
		Comment: "added",
		Enabled: true,
	})

	out := SerializeHosts(original, parsed.ManagedEntries)
	if !strings.Contains(out, "192.168.65.254 host.docker.internal # keep intact") {
		t.Errorf("external/manual line was modified:\n%s", out)
	}
	if !strings.Contains(out, "# 10.20.21.220\tiup11-dm.dev.iup") {
		t.Errorf("disabled managed entry missing:\n%s", out)
	}
	if !strings.Contains(out, "10.20.21.221\tapi.dev.iup # added") {
		t.Errorf("new managed entry missing:\n%s", out)
	}
}

func TestDuplicateDetection(t *testing.T) {
	existing := []Entry{
		{ID: "m-1", IP: "10.20.21.220", Domain: "iup11-dm.dev.iup", Enabled: true},
		{ID: "m-2", IP: "10.20.21.221", Domain: "api.dev.iup", Enabled: true},
	}

	dups := FindDuplicateIDs(existing, "IUP11-DM.DEV.IUP", "")
	if len(dups) != 1 || dups[0] != "m-1" {
		t.Fatalf("expected [m-1], got %+v", dups)
	}

	// Excluding m-1 when editing m-1 should report no duplicates
	if dupsEdit := FindDuplicateIDs(existing, "iup11-dm.dev.iup", "m-1"); len(dupsEdit) != 0 {
		t.Fatalf("expected no duplicates when excluding self, got %+v", dupsEdit)
	}

	batch := ParseBatchInput("10.0.0.1 api.dev.iup\n10.0.0.2 new.dev.iup\n10.0.0.3 new.dev.iup")
	dupIDs, dupDomains := FindBatchDuplicates(existing, batch)
	if len(dupIDs) != 1 || dupIDs[0] != "m-2" {
		t.Fatalf("expected dupIDs=[m-2], got %+v", dupIDs)
	}
	if len(dupDomains) != 2 {
		t.Fatalf("expected 2 duplicate domains (api.dev.iup and new.dev.iup), got %+v", dupDomains)
	}
}
