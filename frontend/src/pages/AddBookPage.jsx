import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { bookService, getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import BookForm from '../components/BookForm';

const AddBookPage = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [submitting, setSubmitting] = useState(false);

  const handleCreate = async (formData) => {
    setSubmitting(true);
    try {
      const res = await bookService.create(formData);
      showToast(`"${res.book.title}" added to the library catalogue!`, 'success');
      navigate(`/books/${res.book._id}`);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to add book.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">Add New Book</h1>
        <p className="text-sm text-slate-500">
          Register a new title, upload its cover image, and assign shelf inventory
        </p>
      </div>
      <BookForm onSubmit={handleCreate} submitting={submitting} submitLabel="Add Book to Catalogue" />
    </div>
  );
};

export default AddBookPage;
