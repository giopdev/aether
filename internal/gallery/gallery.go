// Package gallery lists the curated wallpapers that ship with Aether. The
// catalog holds locations only. The images stay in their GitHub repositories.
package gallery

import (
	_ "embed"
	"encoding/json"
	"fmt"
	"net/url"
	"path"
	"strings"
	"sync"
)

//go:embed catalog.json
var catalogJSON []byte

// Wallpaper describes one curated image.
type Wallpaper struct {
	URL        string `json:"url"`
	PageURL    string `json:"pageURL"`
	Title      string `json:"title"`
	Collection string `json:"collection"`
	Width      int    `json:"width"`
	Height     int    `json:"height"`
	Size       int64  `json:"size"`
	Animated   bool   `json:"animated"`
}

type catalog struct {
	Repositories []struct {
		Name   string `json:"name"`
		Commit string `json:"commit"`
	} `json:"repositories"`
	Wallpapers []struct {
		Repository int    `json:"repository"`
		Path       string `json:"path"`
		Title      string `json:"title"`
		Collection string `json:"collection"`
		Width      int    `json:"width"`
		Height     int    `json:"height"`
		Size       int64  `json:"size"`
	} `json:"wallpapers"`
}

// List returns the curated wallpapers in display order.
var List = sync.OnceValues(func() ([]Wallpaper, error) {
	var c catalog
	if err := json.Unmarshal(catalogJSON, &c); err != nil {
		return nil, fmt.Errorf("read gallery catalog: %w", err)
	}
	wallpapers := make([]Wallpaper, 0, len(c.Wallpapers))
	for _, w := range c.Wallpapers {
		if w.Repository < 0 || w.Repository >= len(c.Repositories) {
			return nil, fmt.Errorf("gallery wallpaper %q has an unknown repository", w.Path)
		}
		repo := c.Repositories[w.Repository]
		wallpapers = append(wallpapers, Wallpaper{
			URL:        githubURL("raw.githubusercontent.com", repo.Name, repo.Commit, w.Path),
			PageURL:    githubURL("github.com", repo.Name, "blob", repo.Commit, w.Path),
			Title:      w.Title,
			Collection: w.Collection,
			Width:      w.Width,
			Height:     w.Height,
			Size:       w.Size,
			Animated:   strings.EqualFold(path.Ext(w.Path), ".gif"),
		})
	}
	return wallpapers, nil
})

func githubURL(host string, segments ...string) string {
	u := url.URL{Scheme: "https", Host: host, Path: "/" + strings.Join(segments, "/")}
	return u.String()
}
