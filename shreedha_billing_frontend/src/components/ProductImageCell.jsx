import React, { useRef, useState } from 'react';

const UPLOAD_ENDPOINT = '/api/pos/product/image'; // apna exact backend route rakh lena

const ProductImageCell = ({ product, onImageUpdated }) => {
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  const handlePickFile = () => {
    if (!uploading) fileInputRef.current?.click();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !product?._id) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('sku', product.sku || '');
      formData.append('barcode', String(product.barcode || ''));

      const res = await fetch(`${UPLOAD_ENDPOINT}/${product._id}`, {
        method: 'PATCH', // ya POST agar backend waisa hai
        body: formData
      });

      if (!res.ok) throw new Error('Upload failed');
      const data = await res.json();
      const nextUrl = data?.imageUrl || data?.product?.imageUrl || '';

      if (nextUrl && typeof onImageUpdated === 'function') {
        onImageUpdated(product._id, nextUrl);
      }
    } catch (err) {
      console.error('Image upload error:', err);
      alert('Image upload nahi ho payi, route/auth check kar le.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="relative inline-flex items-center justify-center">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />
      <button
        type="button"
        onClick={handlePickFile}
        disabled={uploading}
        title="Click karke photo upload karo"
        className="w-11 h-11 rounded-lg border border-stone-200 bg-stone-50 hover:border-amber-500 overflow-hidden flex items-center justify-center cursor-pointer transition-colors disabled:opacity-60"
      >
        {uploading ? (
          <span className="text-[9px] font-extrabold text-amber-700">...</span>
        ) : product?.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.sku || 'product'}
            className="w-full h-full object-cover"
          />
        ) : (
          <span className="text-[9px] font-extrabold text-stone-500 uppercase">
            + Img
          </span>
        )}
      </button>
    </div>
  );
};

export default ProductImageCell;