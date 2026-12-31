<script lang="ts">
    import {onDestroy} from 'svelte';
    import GitHubCard from '$lib/components/github/GitHubCard.svelte';
    import CardSizeToggle from '$lib/components/shared/CardSizeToggle.svelte';
    import EmptyState from '$lib/components/shared/EmptyState.svelte';
    import ImagePreview from '$lib/components/shared/ImagePreview.svelte';
    import LoadingState from '$lib/components/shared/LoadingState.svelte';
    import SearchIcon from '$lib/components/shared/SearchIcon.svelte';
    import Segmented from '$lib/components/shared/Segmented.svelte';
    import ViewHeader from '$lib/components/shared/ViewHeader.svelte';
    import {getCardSize, CARD_MIN_WIDTH} from '$lib/stores/cardsize.svelte';
    import {showToast} from '$lib/stores/ui.svelte';
    import {openURL} from '$lib/utils/browser';
    import {observeIntersection} from '$lib/utils/intersection';
    import {
        getKind,
        getCollection,
        getCollections,
        getQuery,
        getError,
        getMatches,
        getIsLoaded,
        setKind,
        setCollection,
        setQuery,
        clearFilters,
        loadGallery,
    } from '$lib/stores/gallery.svelte';

    const KINDS = [
        {value: 'animated', label: 'Animated', title: 'GIF wallpapers'},
        {value: 'still', label: 'Still', title: 'Still wallpapers'},
    ] as const;
    const CARDS_PER_STEP = 60;

    let matches = $derived(getMatches());
    let shownCount = $state(CARDS_PER_STEP);
    let shown = $derived(matches.slice(0, shownCount));
    let scrollEl = $state<HTMLDivElement | null>(null);
    let sentinel = $state<HTMLDivElement | null>(null);
    let previewIndex = $state(-1);
    let previewSrc = $state('');
    let previewSequence = 0;

    void loadGallery();
    onDestroy(() => previewSequence++);

    $effect(() => {
        void matches;
        shownCount = CARDS_PER_STEP;
        if (scrollEl) scrollEl.scrollTop = 0;
    });

    // A new observer reports its first state, so each step continues until
    // the sentinel leaves the area near the viewport.
    $effect(() => {
        if (!sentinel || shownCount >= matches.length) return;
        return observeIntersection(
            sentinel,
            entry => {
                if (entry.isIntersecting) shownCount += CARDS_PER_STEP;
            },
            {root: scrollEl, rootMargin: '600px 0px'}
        );
    });

    function closePreview() {
        previewSequence++;
        previewIndex = -1;
        previewSrc = '';
    }

    async function showPreview(index: number) {
        const wallpaper = matches[index];
        if (!wallpaper) return;
        const sequence = ++previewSequence;
        previewIndex = index;
        previewSrc = '';
        try {
            const {ReadRemoteImage} = await import(
                '../../../../wailsjs/go/main/App'
            );
            const source = await ReadRemoteImage(wallpaper.url);
            if (sequence === previewSequence) previewSrc = source;
        } catch {
            if (sequence !== previewSequence) return;
            closePreview();
            showToast('Could not load the wallpaper preview');
        }
    }
</script>

<div class="flex h-full flex-col">
    <ViewHeader>
        <h2 class="text-fg-primary shrink-0 text-[13.5px] font-semibold">
            Gallery
        </h2>
        <Segmented
            options={KINDS}
            value={getKind()}
            onchange={setKind}
            label="Wallpaper type"
        />
        <select
            class="!bg-bg-primary !border-border text-fg-secondary focus:!border-accent h-8 min-w-[130px] border px-2.5 text-[12px] outline-none"
            value={getCollection()}
            onchange={e => setCollection(e.currentTarget.value)}
            aria-label="Collection"
        >
            <option value="">All collections</option>
            {#each getCollections() as name (name)}
                <option value={name}>{name}</option>
            {/each}
        </select>
        <label
            class="bg-bg-primary border-border focus-within:border-accent text-fg-dimmed flex h-8 min-w-[140px] max-w-[280px] flex-1 items-center gap-2 border px-2.5 transition-colors"
        >
            <SearchIcon size="h-3.5 w-3.5" />
            <input
                type="search"
                value={getQuery()}
                oninput={e => setQuery(e.currentTarget.value)}
                placeholder="Search gallery…"
                aria-label="Search gallery"
                class="text-fg-primary min-w-0 flex-1 bg-transparent text-[12px] outline-none"
            />
        </label>
        <div class="ml-auto flex shrink-0 items-center gap-3">
            <span class="text-fg-dimmed text-[11.5px] tabular-nums"
                >{matches.length.toLocaleString()} wallpapers</span
            >
            <CardSizeToggle />
        </div>
    </ViewHeader>

    <div bind:this={scrollEl} class="flex-1 overflow-y-auto p-4">
        {#if getError()}
            <EmptyState
                title="Gallery unavailable"
                body={getError()}
                actionLabel="Retry"
                onaction={loadGallery}
            />
        {:else if !getIsLoaded()}
            <LoadingState message="Loading gallery…" />
        {:else if matches.length === 0}
            <EmptyState
                title="No matching wallpapers"
                body="Try a different search or collection."
                actionLabel="Clear filters"
                onaction={clearFilters}
            />
        {:else}
            <div
                class="grid gap-3"
                style:grid-template-columns="repeat(auto-fill, minmax({CARD_MIN_WIDTH[
                    getCardSize()
                ]}px, 1fr))"
            >
                {#each shown as wallpaper, i (wallpaper.url)}
                    <GitHubCard
                        image={{
                            name: wallpaper.title,
                            url: wallpaper.url,
                            size: wallpaper.size,
                        }}
                        resolution="{wallpaper.width}×{wallpaper.height}"
                        onpreview={() => showPreview(i)}
                        onvisit={() => openURL(wallpaper.pageURL)}
                    />
                {/each}
            </div>
            <div bind:this={sentinel} aria-hidden="true"></div>
        {/if}
    </div>
</div>

<ImagePreview
    src={previewSrc}
    alt={matches[previewIndex]?.title}
    open={previewIndex >= 0}
    onclose={closePreview}
    hasPrev={previewIndex > 0}
    hasNext={previewIndex < matches.length - 1}
    onprev={() => showPreview(previewIndex - 1)}
    onnext={() => showPreview(previewIndex + 1)}
/>
