import React, { useState, useRef } from 'react';
import { Upload, X, Loader2 } from 'lucide-react';
import { deleteCloudinaryImage, uploadCloudinaryImage, compressImageToDataUrl } from '../../utils/cloudinary';

interface ImageUploadProps {
  images: string[];
  onChange: (urls: string[]) => void;
  maxImages?: number;
}

export default function ImageUpload({ images, onChange, maxImages }: ImageUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [linkInput, setLinkInput] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragItem = useRef<number | null>(null);
  const dragOverItem = useRef<number | null>(null);

  const showUploadControls = !maxImages || (images || []).length < maxImages;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    const newUrls: string[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (!file.type.startsWith('image/')) continue;

        try {
          const cloudUrl = await uploadCloudinaryImage(file);
          newUrls.push(cloudUrl);
        } catch (cloudErr) {
          console.warn('Cloudinary upload failed, using local compression fallback:', cloudErr);
          const dataUrl = await compressImageToDataUrl(file, 1400, 1400, 0.84);
          newUrls.push(dataUrl);
        }
      }

      if (newUrls.length > 0) {
        onChange([...(images || []), ...newUrls]);
      }
    } catch (error) {
      console.error('Error uploading images:', error);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const removeImage = async (indexToRemove: number) => {
    const imageToRemove = images[indexToRemove];
    const newImages = (images || []).filter((_, index) => index !== indexToRemove);
    onChange(newImages);

    if (imageToRemove && imageToRemove.includes('cloudinary.com')) {
      await deleteCloudinaryImage(imageToRemove);
    }
  };

  const handleAddLink = () => {
    if (!linkInput.trim()) return;
    onChange([...(images || []), linkInput.trim()]);
    setLinkInput('');
  };

  const handleDragStart = (e: React.DragEvent, position: number) => {
    dragItem.current = position;
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/html', e.currentTarget.outerHTML);
    }
  };

  const handleDragEnter = (_e: React.DragEvent, position: number) => {
    dragOverItem.current = position;
  };

  const handleDragEnd = () => {
    if (dragItem.current !== null && dragOverItem.current !== null && dragItem.current !== dragOverItem.current) {
      const newImages = [...(images || [])];
      const draggedItemContent = newImages[dragItem.current];
      newImages.splice(dragItem.current, 1);
      newImages.splice(dragOverItem.current, 0, draggedItemContent);
      onChange(newImages);
    }
    dragItem.current = null;
    dragOverItem.current = null;
  };

  return (
    <div className="space-y-3 w-full">
      <div className="flex flex-wrap gap-3">
        {(images || []).map((url, index) => (
          <div
            key={index}
            draggable
            onDragStart={(e) => handleDragStart(e, index)}
            onDragEnter={(e) => handleDragEnter(e, index)}
            onDragEnd={handleDragEnd}
            onDragOver={(e) => e.preventDefault()}
            className="relative w-24 h-24 rounded-xl border border-[#ededed]/15 overflow-hidden bg-[#141415] cursor-grab active:cursor-grabbing"
          >
            {index === 0 && (
              <div className="absolute bottom-0 w-full bg-[#dc2626] text-white text-[11px] font-medium text-center py-0.5 z-10">
                Main
              </div>
            )}
            <img src={url} alt={`Product ${index + 1}`} className="w-full h-full object-cover pointer-events-none" />
            <button
              type="button"
              onClick={() => removeImage(index)}
              title="Remove photo"
              aria-label="Remove photo"
              className="absolute top-1.5 right-1.5 bg-[#0f0f10]/85 hover:bg-[#dc2626] text-white rounded-md p-1 transition-colors border border-white/15"
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>
          </div>
        ))}

        {showUploadControls && (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="w-24 h-24 border border-dashed border-[#ededed]/25 rounded-xl flex flex-col items-center justify-center gap-1.5 hover:border-[#dc2626] hover:bg-[#232325] transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-[#a1a1a6] hover:text-[#ededed] bg-[#141415]"
          >
            {isUploading ? (
              <Loader2 className="w-5 h-5 animate-spin text-[#dc2626]" />
            ) : (
              <>
                <Upload className="w-5 h-5" strokeWidth={1.5} />
                <span className="text-[12px] font-medium">Upload</span>
              </>
            )}
          </button>
        )}
      </div>

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        multiple
        accept="image/*"
        className="hidden"
      />

      {showUploadControls && (
        <div className="space-y-2.5 pt-1">
          <p className="text-[12px] text-[#85858b]">
            Drag photos to reorder. The first photo is the main store image.
          </p>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Or paste an image URL"
              value={linkInput}
              onChange={(e) => setLinkInput(e.target.value)}
              className="flex-1 bg-[#141415] border border-[#ededed]/10 rounded-lg px-3 h-9 text-[#ededed] text-[13px] placeholder-[#85858b] focus:outline-none focus:border-[#ededed]/30 transition-colors"
            />
            <button
              type="button"
              onClick={handleAddLink}
              className="bg-[#232325] hover:bg-[#2c2c2e] border border-[#ededed]/10 text-[#ededed] px-3.5 h-9 rounded-lg text-[13px] font-medium transition-colors shrink-0"
            >
              Add URL
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
