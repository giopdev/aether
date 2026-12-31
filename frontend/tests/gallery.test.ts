import {beforeEach, expect, test, vi} from 'vitest';
import {
    ListGallery,
    ReadImageAsDataURL,
    ReadRemoteImage,
} from '../wailsjs/go/main/App';
import type {gallery} from '../wailsjs/go/models';

vi.mock('../wailsjs/go/main/App', () => ({
    ListGallery: vi.fn(),
    ReadImageAsDataURL: vi.fn(),
    ReadRemoteImage: vi.fn(),
}));

function entry(title: string, collection: string, file: string) {
    return {
        url: `https://raw.githubusercontent.com/o/r/c/${file}`,
        pageURL: `https://github.com/o/r/blob/c/${file}`,
        title,
        collection,
        width: 1920,
        height: 1080,
        size: 1000,
        animated: file.endsWith('.gif'),
    } as gallery.Wallpaper;
}

const CATALOG = [
    entry('Rainy street', 'City', 'a.gif'),
    entry('Forest river', 'Nature', 'b.gif'),
    entry('Mountain lake', 'Nord', 'c.png'),
];

beforeEach(() => {
    vi.stubGlobal(
        'IntersectionObserver',
        class {
            observe() {}
            disconnect() {}
        }
    );
    vi.resetModules();
});

async function freshStore(catalog = CATALOG) {
    vi.mocked(ListGallery).mockResolvedValue(catalog);
    const store = await import('../src/lib/stores/gallery.svelte');
    await store.loadGallery();
    return store;
}

const titles = (list: gallery.Wallpaper[]) => list.map(w => w.title);

test('separates animated and still wallpapers', async () => {
    const store = await freshStore();
    expect(titles(store.getMatches())).toEqual([
        'Rainy street',
        'Forest river',
    ]);
    expect(store.getCollections()).toEqual(['City', 'Nature']);

    store.setCollection('City');
    expect(titles(store.getMatches())).toEqual(['Rainy street']);

    store.setKind('still');
    expect(titles(store.getMatches())).toEqual(['Mountain lake']);
});

test('search matches every word in the title or collection', async () => {
    const store = await freshStore();
    store.setQuery('NATURE river');
    expect(titles(store.getMatches())).toEqual(['Forest river']);
    store.setQuery('nature street');
    expect(store.getMatches()).toEqual([]);
    store.clearFilters();
    expect(store.getMatches()).toHaveLength(2);
});

test('a failed load can be retried', async () => {
    vi.mocked(ListGallery).mockRejectedValueOnce('broken catalog');
    const store = await import('../src/lib/stores/gallery.svelte');
    await store.loadGallery();
    expect(store.getError()).toBe('broken catalog');

    vi.mocked(ListGallery).mockResolvedValue(CATALOG);
    await store.loadGallery();
    expect(store.getError()).toBe('');
    expect(store.getMatches()).toHaveLength(2);
});

async function renderTile(path: string) {
    const setup = await import('./setup');
    const {createRawSnippet} = await import('svelte');
    const {default: WallpaperTile} = await import(
        '../src/lib/components/shared/WallpaperTile.svelte'
    );
    const noop = () => {};
    const {target} = setup.render(WallpaperTile, {
        path,
        name: 'Tile',
        onuse: noop,
        onwallpaperonly: noop,
        onpreview: noop,
        onaddextra: noop,
        thumb: createRawSnippet(() => ({render: () => '<i>thumb</i>'})),
    });
    const hover = async (type: 'pointerenter' | 'pointerleave') => {
        target.firstElementChild!.dispatchEvent(new Event(type));
        await setup.settle();
        await vi.advanceTimersByTimeAsync(200);
        await setup.settle();
    };
    return {target, hover};
}

test('a GIF plays only while the pointer is over its tile', async () => {
    vi.useFakeTimers();
    vi.mocked(ReadRemoteImage).mockResolvedValue('data:image/gif;base64,AA');
    const {target, hover} = await renderTile(CATALOG[0].url);
    expect(target.textContent).toContain('GIF');
    expect(target.querySelector('img')).toBeNull();

    await hover('pointerenter');
    expect(target.querySelector('img')?.src).toBe('data:image/gif;base64,AA');
    expect(ReadRemoteImage).toHaveBeenCalledWith(CATALOG[0].url);

    await hover('pointerleave');
    expect(target.querySelector('img')).toBeNull();
});

test('local GIFs are read from disk and still images never play', async () => {
    vi.useFakeTimers();
    vi.mocked(ReadImageAsDataURL).mockResolvedValue('data:image/gif;base64,BB');
    vi.mocked(ReadRemoteImage).mockClear();
    const local = await renderTile('/home/me/Wallpapers/a.GIF');
    await local.hover('pointerenter');
    expect(local.target.querySelector('img')?.src).toBe(
        'data:image/gif;base64,BB'
    );

    vi.mocked(ReadImageAsDataURL).mockClear();
    const still = await renderTile('/home/me/Wallpapers/a.png');
    await still.hover('pointerenter');
    expect(still.target.textContent).not.toContain('GIF');
    expect(ReadImageAsDataURL).not.toHaveBeenCalled();
    expect(ReadRemoteImage).not.toHaveBeenCalled();
});

test('the browser lists the catalog and switches to still wallpapers', async () => {
    vi.mocked(ListGallery).mockResolvedValue(CATALOG);
    const setup = await import('./setup');
    const {default: GalleryBrowser} = await import(
        '../src/lib/components/gallery/GalleryBrowser.svelte'
    );
    const {target} = setup.render(GalleryBrowser, {});
    await setup.settle();
    expect(target.textContent).toContain('Rainy street');
    expect(target.textContent).toContain('1920×1080');

    setup.button(target, 'Still').click();
    await setup.settle();
    expect(target.textContent).toContain('Mountain lake');
    expect(target.textContent).not.toContain('Rainy street');
});
