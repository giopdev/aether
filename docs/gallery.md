# Gallery

The `Gallery` tab holds curated wallpapers from public GitHub repositories.
The catalog ships with Aether, so browsing needs no account, API key, or search request.

## Browse

1. Open the `Gallery` tab, or start Aether with `aether --tab gallery`.
2. Select `Animated` or `Still`.
3. Narrow the list with the collection menu or the search box.
4. Select `Use` on a wallpaper.

Hover over a card marked `GIF` to play it.
The link button opens the image in its source repository.
The images belong to their artists. Check the source before you redistribute one.

## Animated wallpapers

Aether extracts colors from the first frame of a GIF and applies the original file.
The blur and edit tools create a still copy.
See [Standalone Usage](standalone.md#animated-wallpapers) for wallpaper programs that play GIFs.

## Catalog format

`internal/gallery/catalog.json` lists each repository with a fixed commit, and each wallpaper with its path in that commit.
A fixed commit keeps each link on the image that was reviewed.
Add only wide images that are safe for work, up to 50 MB.
