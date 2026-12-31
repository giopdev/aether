import type {gallery} from '../../../wailsjs/go/models';

export type GalleryKind = 'animated' | 'still';

let wallpapers = $state.raw<gallery.Wallpaper[]>([]);
let kind = $state<GalleryKind>('animated');
let collection = $state('');
let query = $state('');
let error = $state('');

let ofKind = $derived(
    wallpapers.filter(w => w.animated === (kind === 'animated'))
);
let collections = $derived([...new Set(ofKind.map(w => w.collection))]);
let matches = $derived.by(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return ofKind.filter(w => {
        if (collection && w.collection !== collection) return false;
        const text = `${w.title} ${w.collection}`.toLowerCase();
        return words.every(word => text.includes(word));
    });
});

export function getKind(): GalleryKind {
    return kind;
}
export function getCollection(): string {
    return collection;
}
export function getCollections(): string[] {
    return collections;
}
export function getQuery(): string {
    return query;
}
export function getError(): string {
    return error;
}
export function getMatches(): gallery.Wallpaper[] {
    return matches;
}
export function getIsLoaded(): boolean {
    return wallpapers.length > 0;
}

export function setKind(value: GalleryKind): void {
    kind = value;
    collection = '';
}
export function setCollection(value: string): void {
    collection = value;
}
export function setQuery(value: string): void {
    query = value;
}
export function clearFilters(): void {
    collection = '';
    query = '';
}

export async function loadGallery(): Promise<void> {
    if (getIsLoaded()) return;
    error = '';
    try {
        const {ListGallery} = await import('../../../wailsjs/go/main/App');
        wallpapers = await ListGallery();
    } catch (failure: unknown) {
        error = String(failure);
    }
}
