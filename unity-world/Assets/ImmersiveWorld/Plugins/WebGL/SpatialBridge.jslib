mergeInto(LibraryManager.library, {
  WorldReady: function() {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('immersive-unity-ready'));
    }
  }
});
