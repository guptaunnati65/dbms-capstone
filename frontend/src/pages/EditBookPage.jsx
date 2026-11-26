import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { bookService, getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import BookForm from '../components/BookForm';
import LoadingSpinner from '../components/LoadingSpinner';

const EditBookPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    bookService
      .getById(id)
      .then((res) => setBook(res.book))
      .catch((err) => {
        showToast(getErrorMessage(err, 'Book not found.'), 'error');
        navigate('/books');
      })
      .finally(() => setLoading(false));
  }, [id, navigate, showToast]);

  const handleUpdate = async (formData) => {
    setSubmitting(true);
    try {
      const res = await bookService.update(id, formData);
      showToast('Book information updated successfully.', 'success');
      navigate(`/books/${res.book._id}`);
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update book.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading book details..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">Edit Book</h1>
        <p className="text-sm text-slate-500">
          Update bibliographic metadata, shelf placement, or copy inventory
        </p>
      </div>
      <BookForm
        initialData={book}
        onSubmit={handleUpdate}
        submitting={submitting}
        submitLabel="Update Book"
      />
    </div>
  );
};

export default EditBookPage;
