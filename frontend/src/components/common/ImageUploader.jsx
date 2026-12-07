import { Camera, RefreshCw, Trash2, Upload } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  formatFileSize,
  validateImageDimensions,
  validateImageFileSync,
} from '../../utilities/imageValidation';

/**
 * Reusable Neo-Editorial image uploader supporting device file selection,
 * drag-and-drop, browser camera capture, format/size/resolution validation,
 * and preview with replace/remove controls.
 */
export function ImageUploader({
  label = 'Meal Photograph',
  helperText = 'Accepted formats: JPEG, PNG, WebP (up to 8 MB).',
  file,
  disabled = false,
  onFileChange,
  onValidationError,
}) {
  const inputId = useId();
  const cameraInputId = useId();
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const objectUrlRef = useRef(null);

  const [isDragging, setIsDragging] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [dimensions, setDimensions] = useState(null);
  const [localError, setLocalError] = useState(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraBusy, setCameraBusy] = useState(false);

  const supportsLiveCamera =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function');

  const revokePreviewUrl = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, []);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
    setCameraBusy(false);
  }, []);

  useEffect(() => {
    return () => {
      revokePreviewUrl();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, [revokePreviewUrl]);

  const emitError = useCallback(
    (msg) => {
      setLocalError(msg);
      if (typeof onValidationError === 'function') {
        onValidationError(msg);
      }
    },
    [onValidationError]
  );

  const processCandidateFile = useCallback(
    async (candidateFile) => {
      if (!candidateFile) return;

      const syncCheck = validateImageFileSync(candidateFile);
      if (!syncCheck.valid) {
        revokePreviewUrl();
        setPreviewUrl(null);
        setDimensions(null);
        onFileChange(null);
        emitError(syncCheck.error);
        return;
      }

      const nextUrl = URL.createObjectURL(candidateFile);
      const dimCheck = await validateImageDimensions(nextUrl);

      if (!dimCheck.valid) {
        URL.revokeObjectURL(nextUrl);
        revokePreviewUrl();
        setPreviewUrl(null);
        setDimensions(null);
        onFileChange(null);
        emitError(dimCheck.error);
        return;
      }

      revokePreviewUrl();
      objectUrlRef.current = nextUrl;
      setPreviewUrl(nextUrl);
      setDimensions(
        dimCheck.width && dimCheck.height
          ? { width: dimCheck.width, height: dimCheck.height }
          : null
      );
      setLocalError(null);
      if (typeof onValidationError === 'function') {
        onValidationError(null);
      }
      onFileChange(candidateFile);
    },
    [emitError, onFileChange, onValidationError, revokePreviewUrl]
  );

  const handleInputSelect = (e) => {
    const selected = e.target.files?.[0] || null;
    e.target.value = '';
    if (selected) {
      processCandidateFile(selected);
    }
  };

  const handleRemove = () => {
    revokePreviewUrl();
    setPreviewUrl(null);
    setDimensions(null);
    setLocalError(null);
    if (typeof onValidationError === 'function') {
      onValidationError(null);
    }
    onFileChange(null);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const droppedFile = e.dataTransfer?.files?.[0] || null;
    if (droppedFile) {
      processCandidateFile(droppedFile);
    }
  };

  const handleOpenLiveCamera = async () => {
    if (!supportsLiveCamera || disabled) return;
    setLocalError(null);
    setCameraBusy(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      });
    } catch {
      // Fall back gracefully to native mobile camera input or explain permission denial
      if (cameraInputRef.current) {
        cameraInputRef.current.click();
      } else {
        emitError('Camera access was denied or unavailable. Upload an image from your device instead.');
      }
    } finally {
      setCameraBusy(false);
    }
  };

  const handleCaptureFrame = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      emitError('Camera feed is not ready yet. Wait a moment and try capturing again.');
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        stopCameraStream();
        if (!blob) {
          emitError('Unable to capture frame from camera.');
          return;
        }
        const capturedFile = new File([blob], `meal-capture-${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        processCandidateFile(capturedFile);
      },
      'image/jpeg',
      0.92
    );
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-baseline justify-between gap-2">
        <label
          htmlFor={inputId}
          className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#595E59]"
        >
          {label}
        </label>
        <span className="text-[10px] text-[#7E827D]">JPEG · PNG · WebP · Max 8 MB</span>
      </div>

      {/* Hidden Device File Input & Native Camera Capture Input */}
      <input
        ref={fileInputRef}
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={disabled}
        onChange={handleInputSelect}
        className="sr-only"
      />
      <input
        ref={cameraInputRef}
        id={cameraInputId}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        disabled={disabled}
        onChange={handleInputSelect}
        className="sr-only"
      />

      {/* Live Browser Camera Viewfinder */}
      {cameraOpen ? (
        <div className="border border-[#202420]/30 bg-[#E7E5DF] p-3">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="max-h-64 w-full border border-[#202420]/15 bg-[#202420] object-cover"
          />
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleCaptureFrame}
              className="inline-flex items-center gap-1.5 border border-[#48634D] bg-[#48634D] px-3.5 py-1.5 text-xs font-medium text-[#F5F3ED] hover:border-[#202420] hover:bg-[#202420]"
            >
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Capture Photograph</span>
            </button>
            <button
              type="button"
              onClick={stopCameraStream}
              className="border border-[#202420]/25 bg-[#F5F3ED] px-3 py-1.5 text-xs font-medium text-[#202420] hover:bg-[#E7E5DF]"
            >
              Cancel Camera
            </button>
          </div>
        </div>
      ) : file && previewUrl ? (
        /* Image Preview with Replace & Remove */
        <div className="border border-[#202420]/20 bg-[#E7E5DF]/35">
          <div className="flex justify-center border-b border-[#202420]/12 bg-[#E7E5DF]/50 p-3">
            <img
              src={previewUrl}
              alt={`Preview of ${file.name}`}
              className="max-h-56 w-auto object-contain"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5">
            <div className="min-w-0 flex-1 text-xs">
              <div className="truncate font-medium text-[#202420]">{file.name}</div>
              <div className="mt-0.5 font-mono text-[10px] text-[#595E59]">
                {formatFileSize(file.size)}
                {dimensions ? ` · ${dimensions.width}×${dimensions.height}px` : ''}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={disabled}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 border border-[#202420]/25 bg-[#F5F3ED] px-2.5 py-1 text-[11px] font-medium text-[#202420] hover:border-[#202420] hover:bg-[#E7E5DF] disabled:opacity-50"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                <span>Replace</span>
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={handleRemove}
                className="inline-flex items-center gap-1 border border-[#202420]/25 bg-[#F5F3ED] px-2.5 py-1 text-[11px] font-medium text-[#595E59] hover:border-[#B84F38] hover:text-[#B84F38] disabled:opacity-50"
              >
                <Trash2 className="h-3 w-3" aria-hidden="true" />
                <span>Remove</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Drag-and-Drop + Device Upload + Camera Capture Dropzone */
        <div
          onDragEnter={handleDragOver}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`border border-dashed px-4 py-6 text-center transition-colors ${
            isDragging
              ? 'border-[#48634D] bg-[#48634D]/8'
              : 'border-[#202420]/25 bg-[#E7E5DF]/30'
          }`}
        >
          <p className="text-xs font-medium text-[#202420]">
            Drag and drop a photograph here, or select an upload method below.
          </p>
          <p className="mt-1 text-[11px] text-[#595E59]">{helperText}</p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              disabled={disabled}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 border border-[#202420] bg-[#F5F3ED] px-3.5 py-1.5 text-xs font-medium text-[#202420] transition-colors hover:bg-[#202420] hover:text-[#F5F3ED] disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Upload from Device</span>
            </button>

            {supportsLiveCamera ? (
              <button
                type="button"
                disabled={disabled || cameraBusy}
                onClick={handleOpenLiveCamera}
                className="inline-flex items-center gap-1.5 border border-[#202420]/25 bg-[#F5F3ED] px-3.5 py-1.5 text-xs font-medium text-[#202420] transition-colors hover:border-[#202420] hover:bg-[#E7E5DF] disabled:opacity-50"
              >
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{cameraBusy ? 'Opening Camera…' : 'Use Camera'}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={disabled}
                onClick={() => cameraInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 border border-[#202420]/25 bg-[#F5F3ED] px-3.5 py-1.5 text-xs font-medium text-[#202420] transition-colors hover:border-[#202420] hover:bg-[#E7E5DF] disabled:opacity-50"
              >
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Capture Photo</span>
              </button>
            )}
          </div>
        </div>
      )}

      {localError && (
        <p role="alert" className="text-xs font-medium text-[#B84F38]">
          {localError}
        </p>
      )}
    </div>
  );
}
