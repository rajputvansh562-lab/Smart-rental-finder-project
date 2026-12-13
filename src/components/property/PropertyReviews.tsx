import { useState, type FormEvent } from 'react';
import { Lock, Star } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import type { Property } from '@/types/rental';

/** A listing's reviews and the form signed-in members use to add one. */
export function PropertyReviews({ property }: { property: Property }) {
  const { user, addPropertyReview, navigate, showToast } = useApp();

  const [cleanliness, setCleanliness] = useState(5);
  const [foodRating, setFoodRating] = useState(4);
  const [facilitiesRating, setFacilitiesRating] = useState(5);
  const [ownerRating, setOwnerRating] = useState(5);
  const [overallRating, setOverallRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const visibleReviews = property.reviews.filter(
    (r) =>
      r.status !== 'rejected' &&
      (r.status !== 'pending' || (user && (r.authorId === user.id || r.author === user.name)))
  );

  const handleAddReview = (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast('Please sign in to submit a verified student review.', 'error');
      navigate('auth');
      return;
    }
    if (reviewComment.trim().length < 10) {
      showToast('Please write at least 10 characters in your review.', 'error');
      return;
    }
    void addPropertyReview(property.id, {
      author: user.name,
      role: user.collegeOrCompany || 'Verified Student',
      rating: overallRating,
      categories: {
        cleanliness,
        food: foodRating,
        facilities: facilitiesRating,
        ownerBehaviour: ownerRating,
        overall: overallRating,
      },
      comment: reviewComment.trim(),
    });
    setReviewComment('');
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-[#0F1E36]">
          Student Reviews ({visibleReviews.length})
        </h2>
        <span className="text-xs text-slate-500">Moderated for authenticity</span>
      </div>

      <div className="mt-4 space-y-5">
        {visibleReviews.map((rev) => (
          <div key={rev.id} className="pb-4 border-b border-slate-100 last:border-0">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-[#0F1E36]">{rev.author}</p>
                  {rev.status === 'pending' && (
                    <span className="text-[11px] font-semibold text-amber-700">
                      · Pending Admin Moderation
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  {rev.role} · {rev.date}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-800 tabular-nums">
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                {rev.rating.toFixed(1)}
              </span>
            </div>

            {rev.categories && (
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500 tabular-nums">
                <span>Cleanliness: {rev.categories.cleanliness}/5</span>
                <span>Food: {rev.categories.food}/5</span>
                <span>Facilities: {rev.categories.facilities}/5</span>
                <span>Owner: {rev.categories.ownerBehaviour}/5</span>
              </div>
            )}

            <p className="mt-2 text-sm text-slate-700">{rev.comment}</p>
          </div>
        ))}
      </div>

      {/* Review Submission (Authenticated Users Only) */}
      <div className="mt-6 pt-5 border-t border-slate-200">
        <h3 className="text-sm font-bold text-[#0F1E36] mb-3">
          Write a Student Review
        </h3>
        {!user ? (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-slate-600 flex items-center gap-2">
              <Lock className="w-4 h-4 text-sky-700 shrink-0" />
              <span>
                Only signed-in users can submit categorized reviews (queued for moderation).
              </span>
            </p>
            <button
              type="button"
              onClick={() => navigate('auth')}
              className="px-4 py-2 text-xs font-semibold bg-[#0F1E36] text-white rounded-lg hover:bg-[#162b4d] whitespace-nowrap cursor-pointer"
            >
              Sign In to Review
            </button>
          </div>
        ) : (
          <form onSubmit={handleAddReview} className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {[
                { label: 'Cleanliness', val: cleanliness, set: setCleanliness },
                { label: 'Food', val: foodRating, set: setFoodRating },
                { label: 'Facilities', val: facilitiesRating, set: setFacilitiesRating },
                { label: 'Owner', val: ownerRating, set: setOwnerRating },
                { label: 'Overall', val: overallRating, set: setOverallRating },
              ].map((cat) => (
                <div key={cat.label}>
                  <label htmlFor={`review-${cat.label}`} className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {cat.label}
                  </label>
                  <select id={`review-${cat.label}`}
                    value={cat.val}
                    onChange={(e) => cat.set(Number(e.target.value))}
                    className="w-full h-9 px-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value={5}>5 — Great</option>
                    <option value={4}>4 — Good</option>
                    <option value={3}>3 — Fair</option>
                    <option value={2}>2 — Poor</option>
                    <option value={1}>1 — Bad</option>
                  </select>
                </div>
              ))}
            </div>
            <textarea
              rows={2}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder={`Reviewing as ${user.name}: Share your experience on cleanliness, food, facilities, and owner behaviour...`}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold bg-[#0F1E36] text-white rounded-lg hover:bg-[#162b4d] cursor-pointer"
            >
              Submit Review for Moderation
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
