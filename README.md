# Qwen3-1.7B Android Web Chat

A no-APK, no-Termux browser chatbot starter for Android Chrome, targeting an 8 GB RAM device.

## Important architecture note

This project is designed to be served from an HTTPS static website (for example, GitHub Pages). It is **not** a reliable `file://` app. Android Chrome restricts the browser capabilities needed for module loading, service workers, WebGPU and offline application caching when an HTML file is opened directly from local storage.

The app uses:
- Transformers.js 3.7.2
- ONNX Runtime Web through Transformers.js
- `onnx-community/Qwen3-1.7B-ONNX`
- `q4f16` model variant, about 1.43 GB for the main ONNX weights
- WebGPU execution
- Transformers.js browser cache for downloaded model files
- Service worker cache for the app shell

**The model is cached inside Chrome's site storage, not beside `index.html` in your phone's file manager.** The model is not bundled in this ZIP. It is downloaded by Transformers.js the first time you press "Download & load model".

## Files

- `index.html` — chat interface and model loader
- `sw.js` — caches the application shell for offline reopening
- `manifest.webmanifest` — browser app metadata

## Setup using GitHub Pages (no app installation)

1. Extract this ZIP.
2. Create a new GitHub repository, or use an existing Pages repository.
3. Upload `index.html`, `sw.js`, and `manifest.webmanifest` to the repository root (or to one folder).
4. Enable GitHub Pages in repository Settings → Pages → Deploy from branch.
5. Open the resulting `https://...github.io/.../` address in Chrome on your Android phone.
6. Keep internet connected. Tap **Check storage**, then **Download & load model**.
7. Wait until the model finishes downloading and the status says **Model ready**. Keep Chrome open and prevent the phone from sleeping during the first download.
8. Reload the page once while online. This lets the active service worker cache the browser runtime assets as they are requested.
9. With internet still on, reload once more if needed, then turn on Airplane mode and reopen the same HTTPS page. Test a new prompt.

## Model details

Model repository:
https://huggingface.co/onnx-community/Qwen3-1.7B-ONNX

The repository includes an ONNX `model_q4f16.onnx` variant listed at approximately 1.43 GB. Transformers.js selects the `q4f16` variant through `dtype: "q4f16"`.

The model card's supported usage pattern is Transformers.js text generation. Model weights and tokenizer assets are downloaded separately from the app source.

## Phone requirements and cautions

- WebGPU must be available in the installed Chrome/Android build.
- 8 GB RAM is a minimum target, not a guarantee. Android reserves memory for the OS and other apps.
- Close other apps and browser tabs before loading.
- Keep several GB of free internal storage. Browser quota is device-managed and can vary.
- The browser may evict site data under storage pressure. Use the Check storage button and grant persistent storage if Chrome offers it.
- First load requires internet. Offline use is only possible after all required model files and runtime assets have been cached successfully.
- This project currently has no guaranteed CPU fallback; it requires WebGPU for the selected `q4f16` path.
- Long context and long generations can cause memory pressure. Start with 128–256 new tokens.

## Privacy

Chat messages are generated on-device. The first model load contacts Hugging Face/CDN endpoints to fetch the runtime and model assets. Once cached, generation itself does not require a model inference server. Browser storage remains subject to Chrome's normal site-data controls.

## Troubleshooting

### "WebGPU unavailable"
Update Chrome and Android System WebView/OS components. WebGPU support depends on the device GPU, driver, Android build and Chrome configuration. This project does not enable hidden Chrome flags automatically.

### Download fails or the tab reloads
Free internal storage, close other apps, keep the screen awake and retry. The browser may need to resume/re-fetch incomplete model assets.

### Offline page opens but model fails
The app shell cache and model cache are separate. Reconnect and press Download & load model again until it reports Model ready. Then test offline.

### Want the model files in the same visible folder?
That is a different implementation requirement. This browser project uses Chrome-managed storage because a local `file://` page cannot reliably host the full WebGPU/worker/runtime stack. To use a visible model folder with a true local path, a local HTTP server or a native runtime is normally required; both conflict with the no-install constraint.
