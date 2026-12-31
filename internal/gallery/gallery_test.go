package gallery

import (
	"net/url"
	"regexp"
	"strings"
	"testing"

	"aether/internal/wallpaper"
)

var pinnedRawPath = regexp.MustCompile(`^/[^/]+/[^/]+/[0-9a-f]{40}/.+`)

func TestCatalogEntriesAreUsable(t *testing.T) {
	wallpapers, err := List()
	if err != nil {
		t.Fatal(err)
	}
	seen := make(map[string]bool, len(wallpapers))
	animated := 0
	for _, w := range wallpapers {
		if err := wallpaper.ValidateRemoteURL(w.URL); err != nil {
			t.Errorf("%s: %v", w.URL, err)
		}
		u, err := url.Parse(w.URL)
		if err != nil {
			t.Fatal(err)
		}
		if !pinnedRawPath.MatchString(u.Path) || u.RawQuery != "" || u.Fragment != "" {
			t.Errorf("%s does not name a file at a fixed commit", w.URL)
		}
		if !wallpaper.IsImageFile(u.Path) {
			t.Errorf("%s is not a supported image", w.URL)
		}
		if w.Title == "" || w.Collection == "" || w.Width <= w.Height || w.Size <= 0 || w.Size > wallpaper.MaxImageBytes {
			t.Errorf("incomplete entry: %+v", w)
		}
		if seen[w.URL] {
			t.Errorf("duplicate entry: %s", w.URL)
		}
		seen[w.URL] = true
		if w.Animated {
			animated++
		}
	}
	if animated == 0 || animated == len(wallpapers) {
		t.Errorf("got %d animated of %d wallpapers, want both kinds", animated, len(wallpapers))
	}
}

func TestGitHubURLEscapesFileNames(t *testing.T) {
	got := githubURL("raw.githubusercontent.com", "owner/repo", "abc", "Live Wallpapers/50% #1?.gif")
	if want := "https://raw.githubusercontent.com/owner/repo/abc/Live%20Wallpapers/50%25%20%231%3F.gif"; got != want {
		t.Errorf("got %s, want %s", got, want)
	}
	if strings.ContainsAny(got, " #?") {
		t.Errorf("unescaped URL %s", got)
	}
}
