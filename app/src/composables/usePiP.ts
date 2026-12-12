import { onScopeDispose, ref } from 'vue';

interface DocumentPictureInPictureWindow extends Window {
  document: Document;
}

interface DocumentPictureInPictureApi {
  requestWindow: (options?: {
    width?: number;
    height?: number;
    disallowReturnToOpener?: boolean;
  }) => Promise<DocumentPictureInPictureWindow>;
}

function getDocumentPiP(): DocumentPictureInPictureApi | null {
  if (typeof window === 'undefined') return null;
  const win = window as Window & {
    documentPictureInPicture?: DocumentPictureInPictureApi;
  };
  return win.documentPictureInPicture &&
    typeof win.documentPictureInPicture.requestWindow === 'function'
    ? win.documentPictureInPicture
    : null;
}

function copyStylesToPiP(pipDoc: Document): void {
  const headNodes = document.head.querySelectorAll('style, link[rel="stylesheet"]');
  headNodes.forEach((node) => {
    pipDoc.head.appendChild(node.cloneNode(true));
  });

  // Ensure crisp dark midnight cyber background inside PiP window
  const baseStyle = pipDoc.createElement('style');
  baseStyle.textContent = `
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: #0c1020;
      color: #edf1ff;
      font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
    }
    #pip-mount {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
    }
  `;
  pipDoc.head.appendChild(baseStyle);
}

export function usePiP() {
  const isPiPSupported = ref<boolean>(getDocumentPiP() !== null);
  const isInPiP = ref<boolean>(false);
  const isFloatingFallback = ref<boolean>(false);
  const pipTarget = ref<HTMLElement | null>(null);

  let activePipWindow: DocumentPictureInPictureWindow | null = null;

  function cleanupPiP(): void {
    pipTarget.value = null;
    isInPiP.value = false;
    activePipWindow = null;
  }

  function closePiP(): void {
    if (activePipWindow) {
      const win = activePipWindow;
      cleanupPiP();
      try {
        win.close();
      } catch {
        // Ignore already-closed PiP window
      }
    } else {
      cleanupPiP();
    }
    isFloatingFallback.value = false;
  }

  async function togglePiP(): Promise<'pip' | 'fallback' | 'closed'> {
    if (isInPiP.value) {
      closePiP();
      return 'closed';
    }

    if (isFloatingFallback.value) {
      isFloatingFallback.value = false;
      return 'closed';
    }

    const api = getDocumentPiP();
    if (!api) {
      isFloatingFallback.value = true;
      return 'fallback';
    }

    try {
      const pipWin = await api.requestWindow({
        width: 340,
        height: 500,
      });

      copyStylesToPiP(pipWin.document);
      const mount = pipWin.document.createElement('div');
      mount.id = 'pip-mount';
      pipWin.document.body.appendChild(mount);

      activePipWindow = pipWin;
      pipTarget.value = mount;
      isInPiP.value = true;

      pipWin.addEventListener('pagehide', cleanupPiP, { once: true });
      return 'pip';
    } catch {
      // Fallback to in-page draggable mini floating dock if PiP request fails/blocked
      cleanupPiP();
      isFloatingFallback.value = true;
      return 'fallback';
    }
  }

  onScopeDispose(() => {
    if (activePipWindow) {
      closePiP();
    }
  });

  return {
    isPiPSupported,
    isInPiP,
    isFloatingFallback,
    pipTarget,
    togglePiP,
    closePiP,
  };
}
