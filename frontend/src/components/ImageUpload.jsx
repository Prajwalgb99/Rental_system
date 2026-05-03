// frontend/src/components/ImageUpload.jsx
import { useState, useRef } from 'react';
import { Upload, X, Image, Loader2 } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';

export default function ImageUpload({ images = [], onImagesChange }) {
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef();

  const handleFileSelect = async (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;

    if (images.length + files.length > 5) {
      toast.error('Maximum 5 images allowed');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      files.forEach((file) => formData.append('images', file));

      const { data } = await api.post('/api/upload/multiple', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      onImagesChange([...images, ...data.urls]);
      toast.success(`${data.count} image(s) uploaded`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const removeImage = (index) => {
    onImagesChange(images.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      {/* Upload area */}
      <div
        onClick={() => !uploading && inputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all
          ${uploading
            ? 'border-brand-500/50 bg-brand-500/5 cursor-not-allowed'
            : 'border-slate-700 hover:border-brand-500/50 hover:bg-slate-800/50'
          }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="hidden"
          onChange={handleFileSelect}
          disabled={uploading}
        />
        {uploading ? (
          <div className="flex flex-col items-center gap-2">
            <Loader2 size={24} className="text-brand-400 animate-spin" />
            <p className="text-slate-400 text-sm">Uploading...</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <Upload size={24} className="text-slate-500" />
            <p className="text-slate-400 text-sm">
              Click to upload images <span className="text-slate-500">(max 5, 5MB each)</span>
            </p>
            <p className="text-slate-600 text-xs">JPG, PNG, WEBP supported</p>
          </div>
        )}
      </div>

      {/* Image previews */}
      {images.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {images.map((url, idx) => (
            <div key={idx} className="relative group rounded-lg overflow-hidden aspect-video bg-slate-800">
              <img src={url} alt={`Property ${idx + 1}`} className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => removeImage(idx)}
                className="absolute top-1 right-1 p-1 rounded-full bg-slate-900/80 text-red-400 
                           opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600 hover:text-white"
              >
                <X size={12} />
              </button>
              {idx === 0 && (
                <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded text-xs bg-brand-500 text-white font-medium">
                  Cover
                </span>
              )}
            </div>
          ))}
          {images.length < 5 && (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="aspect-video rounded-lg border-2 border-dashed border-slate-700 flex items-center 
                         justify-center text-slate-500 hover:border-brand-500/50 hover:text-brand-400 
                         transition-all"
            >
              <Image size={20} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
