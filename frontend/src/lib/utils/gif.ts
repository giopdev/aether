export function isGif(path: string): boolean {
    return /\.gif$/i.test(path);
}

// Reads a local or remote GIF with all of its frames.
export async function loadAnimation(path: string): Promise<string> {
    const {ReadImageAsDataURL, ReadRemoteImage} = await import(
        '../../../wailsjs/go/main/App'
    );
    return path.startsWith('https://')
        ? ReadRemoteImage(path)
        : ReadImageAsDataURL(path);
}
