// frontend/src/components/PropertyForm.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Save, Loader2 } from 'lucide-react';
import ImageUpload from './ImageUpload';
import toast from 'react-hot-toast';
import api from '../utils/api';

const PROPERTY_TYPES = ['apartment', 'house', 'villa', 'studio', 'commercial'];

export default function PropertyForm({ initialData = {}, isEdit = false }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [suggestionLoading, setSuggestionLoading] = useState(false);
  const [suggestion, setSuggestion] = useState(null);
  const [form, setForm] = useState({
    title: initialData.title || '',
    rent: initialData.rent || '',
    location: initialData.location || '',
    description: initialData.description || '',
    availability: initialData.availability !== undefined ? initialData.availability : true,
    bedrooms: initialData.bedrooms || 1,
    bathrooms: initialData.bathrooms || 1,
    propertyType: initialData.propertyType || 'apartment',
    images: initialData.images || [],
  });
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
    setErrors((er) => ({ ...er, [name]: '' }));
  };

  const validate = () => {
    const errs = {};
    if (!form.title || form.title.length < 5) errs.title = 'Title must be at least 5 characters';
    if (!form.rent || isNaN(form.rent) || Number(form.rent) < 0) errs.rent = 'Valid rent amount is required';
    if (!form.location) errs.location = 'Location is required';
    if (!form.description || form.description.length < 20) errs.description = 'Description must be at least 20 characters';
    return errs;
  };

  const handleSuggestPrice = async () => {
    setSuggestion(null);
    setSuggestionLoading(true);
    try {
      const payload = {
        location: form.location,
        propertyType: form.propertyType,
        bedrooms: Number(form.bedrooms),
        bathrooms: Number(form.bathrooms),
        description: form.description,
      };
      const { data } = await api.post('/api/ai/suggest-price', payload);
      setSuggestion(data.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Price suggestion failed');
    } finally {
      setSuggestionLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setLoading(true);
    try {
      const payload = { ...form, rent: Number(form.rent), bedrooms: Number(form.bedrooms), bathrooms: Number(form.bathrooms) };
      if (isEdit) {
        await api.put(`/api/properties/${initialData._id}`, payload);
        toast.success('Property updated!');
      } else {
        await api.post('/api/properties', payload);
        toast.success('Property created!');
      }
      navigate('/owner/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="form-group md:col-span-2">
          <label className="form-label">Property Title *</label>
          <input name="title" placeholder="e.g. Spacious 2BHK in HSR Layout" value={form.title} onChange={handleChange}
            className={errors.title ? 'border-red-500 w-full' : 'w-full'} />
          {errors.title && <p className="text-red-400 text-xs">{errors.title}</p>}
        </div>

        <div className="form-group">
          <label className="form-label">Monthly Rent (₹) *</label>
          <div className="flex gap-3 flex-col sm:flex-row sm:items-end">
            <input name="rent" type="number" min="0" placeholder="25000" value={form.rent} onChange={handleChange}
              className={errors.rent ? 'border-red-500 w-full' : 'w-full'} />
            <button
              type="button"
              onClick={handleSuggestPrice}
              disabled={suggestionLoading}
              className="btn-secondary w-full sm:w-auto"
            >
              {suggestionLoading ? 'Thinking…' : 'Suggest Price'}
            </button>
          </div>
          {errors.rent && <p className="text-red-400 text-xs">{errors.rent}</p>}
          {suggestion && (
            <div className="mt-3 rounded-2xl border border-slate-700 bg-slate-950/80 p-4 text-slate-200">
              <div className="flex items-center justify-between gap-3 mb-3">
                <div>
                  <p className="text-sm text-slate-400">AI Suggestion</p>
                  <p className="text-lg font-semibold text-slate-100">
                    ₹{suggestion.min_rent.toLocaleString('en-IN')} – ₹{suggestion.max_rent.toLocaleString('en-IN')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, rent: suggestion.suggested_rent }))}
                  className="btn-primary text-xs px-3 py-2"
                >
                  Use ₹{suggestion.suggested_rent}
                </button>
              </div>
              <p className="text-sm text-slate-400 leading-relaxed">{suggestion.reasoning}</p>
            </div>
          )}
        </div>

        <div className="form-group">
          <label className="form-label">Location *</label>
          <input name="location" placeholder="e.g. HSR Layout, Bengaluru" value={form.location} onChange={handleChange}
            className={errors.location ? 'border-red-500 w-full' : 'w-full'} />
          {errors.location && <p className="text-red-400 text-xs">{errors.location}</p>}
        </div>

        <div className="form-group">
          <label className="form-label">Property Type</label>
          <select name="propertyType" value={form.propertyType} onChange={handleChange} className="w-full capitalize">
            {PROPERTY_TYPES.map((t) => <option key={t} value={t} className="capitalize">{t}</option>)}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Bedrooms</label>
          <input name="bedrooms" type="number" min="0" max="20" value={form.bedrooms} onChange={handleChange} className="w-full" />
        </div>

        <div className="form-group">
          <label className="form-label">Bathrooms</label>
          <input name="bathrooms" type="number" min="0" max="20" value={form.bathrooms} onChange={handleChange} className="w-full" />
        </div>

        <div className="form-group md:col-span-2">
          <label className="form-label">Description * <span className="text-slate-500 font-normal">(min 20 characters)</span></label>
          <textarea name="description" rows={5} placeholder="Describe the property in detail..." value={form.description}
            onChange={handleChange} className={`w-full resize-none ${errors.description ? 'border-red-500' : ''}`} />
          <div className="flex justify-between">
            {errors.description
              ? <p className="text-red-400 text-xs">{errors.description}</p>
              : <span />
            }
            <span className="text-slate-600 text-xs">{form.description.length} chars</span>
          </div>
        </div>

        <div className="form-group md:col-span-2">
          <label className="form-label">Property Images</label>
          <ImageUpload images={form.images} onImagesChange={(imgs) => setForm((f) => ({ ...f, images: imgs }))} />
        </div>

        <div className="flex items-center gap-3">
          <input
            type="checkbox"
            id="availability"
            name="availability"
            checked={form.availability}
            onChange={handleChange}
            className="w-5 h-5 rounded border-slate-600 bg-slate-800 text-brand-500 cursor-pointer"
          />
          <label htmlFor="availability" className="text-slate-300 cursor-pointer select-none">
            Available for rent
          </label>
        </div>
      </div>

      <div className="flex gap-3 pt-4 border-t border-slate-800">
        <button type="submit" disabled={loading} className="btn-primary flex items-center gap-2">
          {loading ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
          {isEdit ? 'Update Property' : 'Create Property'}
        </button>
        <button type="button" onClick={() => navigate('/owner/dashboard')} className="btn-secondary">
          Cancel
        </button>
      </div>
    </form>
  );
}
