import { useState } from 'react';
import { Upload, Image as ImageIcon, Save, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { resolveCoverUrl } from '../utils/formatters';

const CATEGORIES = [
  'Computer Science',
  'Literature',
  'Science',
  'Mathematics',
  'History',
  'Design',
  'Business',
  'Psychology',
  'Engineering',
  'Philosophy',
];

const BookForm = ({ initialData = {}, onSubmit, submitting, submitLabel = 'Save Book' }) => {
  const [form, setForm] = useState({
    title: initialData.title || '',
    author: initialData.author || '',
    isbn: initialData.isbn || '',
    category: initialData.category || 'Computer Science',
    publisher: initialData.publisher || '',
    publicationYear: initialData.publicationYear || new Date().getFullYear(),
    description: initialData.description || '',
    coverImage: initialData.coverImage || '',
    totalCopies: initialData.totalCopies ?? 1,
    availableCopies: initialData.availableCopies ?? '',
    shelfLocation: initialData.shelfLocation || '',
  });
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(resolveCoverUrl(initialData.coverImage));
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (name === 'coverImage' && !file) {
      setPreviewUrl(resolveCoverUrl(value));
    }
  };

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (!form.title.trim() || !form.author.trim() || !form.isbn.trim()) {
      setError('Title, author, and ISBN are required.');
      return;
    }
    if (Number(form.totalCopies) < 1) {
      setError('Total copies must be at least 1.');
      return;
    }
    if (form.availableCopies !== '' && Number(form.availableCopies) > Number(form.totalCopies)) {
      setError('Available copies cannot exceed total copies.');
      return;
    }

    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => {
      if (v !== '' && v !== null && v !== undefined) {
        fd.append(k, v);
      }
    });
    if (file) {
      fd.append('cover', file);
    }
    onSubmit(fd);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700 font-medium">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Cover Upload & Preview */}
        <div className="card-surface p-6 space-y-4">
          <h3 className="text-sm font-bold text-navy-900">Book Cover Image</h3>
          <div className="aspect-[3/4] max-w-[210px] mx-auto rounded-2xl border-2 border-dashed border-lavender-200 bg-lavender-50/60 overflow-hidden flex items-center justify-center">
            {previewUrl ? (
              <img src={previewUrl} alt="Book cover preview" className="w-full h-full object-cover" />
            ) : (
              <div className="text-center p-4 text-slate-400">
                <ImageIcon className="w-10 h-10 mx-auto mb-2 text-lavender-400" />
                <p className="text-xs font-medium">No cover image selected</p>
              </div>
            )}
          </div>

          <label className="btn-secondary w-full cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>{file ? file.name : 'Upload Cover File'}</span>
            <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
          </label>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Or Cover Image URL
            </label>
            <input
              type="text"
              name="coverImage"
              value={form.coverImage}
              onChange={handleChange}
              placeholder="https://..."
              className="input-field"
            />
          </div>
        </div>

        {/* Right: Book Metadata */}
        <div className="lg:col-span-2 card-surface p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Book Title *
              </label>
              <input
                type="text"
                name="title"
                required
                value={form.title}
                onChange={handleChange}
                placeholder="e.g. Clean Code"
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Author *</label>
              <input
                type="text"
                name="author"
                required
                value={form.author}
                onChange={handleChange}
                placeholder="e.g. Robert C. Martin"
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">ISBN *</label>
              <input
                type="text"
                name="isbn"
                required
                value={form.isbn}
                onChange={handleChange}
                placeholder="e.g. 978-0132350884"
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Category *
              </label>
              <select
                name="category"
                value={form.category}
                onChange={handleChange}
                className="input-field"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Publisher *
              </label>
              <input
                type="text"
                name="publisher"
                required
                value={form.publisher}
                onChange={handleChange}
                placeholder="e.g. Prentice Hall"
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Publication Year *
              </label>
              <input
                type="number"
                name="publicationYear"
                required
                min="1450"
                max={new Date().getFullYear() + 1}
                value={form.publicationYear}
                onChange={handleChange}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Shelf Location *
              </label>
              <input
                type="text"
                name="shelfLocation"
                required
                value={form.shelfLocation}
                onChange={handleChange}
                placeholder="e.g. CS-A1-04"
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Total Copies *
              </label>
              <input
                type="number"
                name="totalCopies"
                required
                min="1"
                value={form.totalCopies}
                onChange={handleChange}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Available Copies
              </label>
              <input
                type="number"
                name="availableCopies"
                min="0"
                max={form.totalCopies}
                value={form.availableCopies}
                onChange={handleChange}
                placeholder="Defaults to total copies"
                className="input-field"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Description *
              </label>
              <textarea
                name="description"
                required
                rows="4"
                value={form.description}
                onChange={handleChange}
                placeholder="Brief synopsis and key topics covered in this book..."
                className="input-field resize-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Link to="/books" className="btn-secondary">
              <ArrowLeft className="w-4 h-4" /> Cancel
            </Link>
            <button type="submit" disabled={submitting} className="btn-primary">
              <Save className="w-4 h-4" />
              {submitting ? 'Saving...' : submitLabel}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
};

export default BookForm;
