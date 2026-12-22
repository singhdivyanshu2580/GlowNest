import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import UserLayout from '../../components/user/UserLayout';
import { useAuth } from '../../context/AuthContext';
import { fetchAuthenticatedFilterOptions } from '../../services/productService';
import { fetchUserProfile, saveUserProfile } from '../../services/profileService';
import '../../styles/UserProfile.css';

const GENDER_OPTIONS = ['Male', 'Female', 'Other', 'Prefer not to say'];
const CATEGORY_OPTIONS = ['Face Care', 'Hair Care', 'Body Care', 'All Categories'];

const FACE_SKIN_TYPES = [
  'Normal skin',
  'Dry skin',
  'Oily skin',
  'Combination skin',
  'Sensitive skin',
  'Not sure',
];

const FACE_CONCERNS = [
  'Acne and pimples',
  'Dark spots',
  'Pigmentation',
  'Blackheads',
  'Whiteheads',
  'Excess oil',
  'Dryness',
  'Dullness',
  'Uneven skin tone',
  'Fine lines',
  'Wrinkles',
  'Visible pores',
  'Redness',
  'Dehydration',
  'Sun protection',
  'Dark circles',
  'Other',
  'No specific concern',
];

const DEFAULT_FACE_PRODUCTS = [
  'Face Wash',
  'Cleanser',
  'Serum',
  'Moisturiser',
  'Sunscreen',
  'Toner',
  'Face Mask',
  'Scrub',
];

const HAIR_TYPES = ['Straight', 'Wavy', 'Curly', 'Coily', 'Not sure'];
const SCALP_TYPES = ['Normal', 'Oily', 'Dry', 'Sensitive', 'Not sure'];
const HAIR_CONCERNS = [
  'Hair fall',
  'Dandruff',
  'Dry hair',
  'Frizzy hair',
  'Split ends',
  'Hair breakage',
  'Damaged hair',
  'Hair thinning',
  'Oily hair',
  'Itchy scalp',
  'Lack of volume',
  'Lack of shine',
  'Other',
  'No specific concern',
];

const DEFAULT_HAIR_PRODUCTS = [
  'Shampoo',
  'Conditioner',
  'Hair Oil',
  'Serum',
  'Hair Mask',
];

const BODY_SKIN_TYPES = ['Normal', 'Dry', 'Oily', 'Combination', 'Sensitive', 'Not sure'];
const BODY_CONCERNS = [
  'Dryness',
  'Body acne',
  'Sun tan',
  'Pigmentation',
  'Body odour',
  'Rough skin',
  'Uneven skin tone',
  'Excess sweating',
  'Dead skin',
  'Cracked heels',
  'Stretch marks',
  'Sun protection',
  'Other',
  'No specific concern',
];

const DEFAULT_BODY_PRODUCTS = [
  'Body Wash',
  'Body Lotion',
  'Body Scrub',
  'Body Cream',
  'Deodorant',
];

const BUDGET_PRESETS = [
  { id: 'under_200', label: 'Under ₹200', min: 0, max: 200 },
  { id: '200_500', label: '₹200–₹500', min: 200, max: 500 },
  { id: '500_1000', label: '₹500–₹1,000', min: 500, max: 1000 },
  { id: '1000_2000', label: '₹1,000–₹2,000', min: 1000, max: 2000 },
  { id: 'above_2000', label: 'Above ₹2,000', min: 2000, max: null },
  { id: 'no_restriction', label: 'No budget restriction', min: null, max: null },
  { id: 'custom', label: 'Custom budget range', min: null, max: null },
];

const PRODUCT_GENDER_PREFS = [
  'Products marketed for men',
  'Products marketed for women',
  'Unisex products',
  'No preference',
];

const ADDITIONAL_PREF_OPTIONS = [
  { key: 'sensitiveHistory', label: 'Sensitive skin or scalp history' },
  { key: 'fragranceFree', label: 'Fragrance-free product preference' },
  { key: 'sulphateFree', label: 'Sulphate-free product preference' },
  { key: 'parabenFree', label: 'Paraben-free product preference' },
  { key: 'vegan', label: 'Vegan product preference' },
  { key: 'crueltyFree', label: 'Cruelty-free product preference' },
];

const EMPTY_FORM = {
  fullName: '',
  age: '',
  gender: '',
  preferredCategories: [],
  faceSkinType: '',
  faceConcerns: [],
  preferredFaceProducts: [],
  hairType: '',
  scalpType: '',
  hairConcerns: [],
  preferredHairProducts: [],
  bodySkinType: '',
  bodyConcerns: [],
  preferredBodyProducts: [],
  minBudget: '',
  maxBudget: '',
  budgetPreset: '',
  preferredBrands: [],
  productGenderPreference: '',
  allergies: '',
  avoidIngredients: '',
  additionalPreferences: {
    sensitiveHistory: false,
    fragranceFree: false,
    sulphateFree: false,
    parabenFree: false,
    vegan: false,
    crueltyFree: false,
  },
  additionalRequirements: '',
};

function mergeUnique(baseList, extraList = []) {
  const seen = new Set(baseList.map((s) => s.toLowerCase()));
  const merged = [...baseList];
  extraList.forEach((item) => {
    if (item && !seen.has(item.toLowerCase())) {
      seen.add(item.toLowerCase());
      merged.push(item);
    }
  });
  return merged;
}

export default function ProfileQuestionnaire() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY_FORM);
  const [profileCompleted, setProfileCompleted] = useState(false);
  const [dbBrands, setDbBrands] = useState([]);
  const [dbSubcategories, setDbSubcategories] = useState({
    face: [],
    hair: [],
    body: [],
  });

  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadInitial() {
      try {
        const [profileRes, allFilters, faceFilters, hairFilters, bodyFilters] = await Promise.all([
          fetchUserProfile(controller.signal),
          fetchAuthenticatedFilterOptions('all', controller.signal),
          fetchAuthenticatedFilterOptions('face-care', controller.signal),
          fetchAuthenticatedFilterOptions('hair-care', controller.signal),
          fetchAuthenticatedFilterOptions('body-care', controller.signal),
        ]);

        if (!active) return;

        const p = profileRes.profile || {};
        setProfileCompleted(Boolean(p.profileCompleted));
        setForm({
          fullName: p.fullName || '',
          age: p.age ?? '',
          gender: p.gender || '',
          preferredCategories: p.preferredCategories || [],
          faceSkinType: p.faceSkinType || '',
          faceConcerns: p.faceConcerns || [],
          preferredFaceProducts: p.preferredFaceProducts || [],
          hairType: p.hairType || '',
          scalpType: p.scalpType || '',
          hairConcerns: p.hairConcerns || [],
          preferredHairProducts: p.preferredHairProducts || [],
          bodySkinType: p.bodySkinType || '',
          bodyConcerns: p.bodyConcerns || [],
          preferredBodyProducts: p.preferredBodyProducts || [],
          minBudget: p.minBudget ?? '',
          maxBudget: p.maxBudget ?? '',
          budgetPreset: p.budgetPreset || '',
          preferredBrands: p.preferredBrands || [],
          productGenderPreference: p.productGenderPreference || '',
          allergies: p.allergies || '',
          avoidIngredients: p.avoidIngredients || '',
          additionalPreferences: {
            ...EMPTY_FORM.additionalPreferences,
            ...(p.additionalPreferences || {}),
          },
          additionalRequirements: p.additionalRequirements || '',
        });

        setDbBrands(allFilters.filters?.brands || []);
        setDbSubcategories({
          face: faceFilters.filters?.subcategories || [],
          hair: hairFilters.filters?.subcategories || [],
          body: bodyFilters.filters?.subcategories || [],
        });
      } catch (err) {
        if (!active || err?.name === 'AbortError') return;
        setErrorMessage(err?.message || 'Unable to load your profile data.');
      } finally {
        if (active) setIsLoading(false);
      }
    }

    loadInitial();
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const activeSteps = useMemo(() => {
    const cats = form.preferredCategories || [];
    const hasAll = cats.includes('All Categories');
    const steps = [
      { id: 'basic', title: 'Basic Information', desc: 'Tell us a little about yourself.' },
      {
        id: 'categories',
        title: 'Personal Care Requirements',
        desc: 'Select the categories you want to focus on.',
      },
    ];
    if (hasAll || cats.includes('Face Care')) {
      steps.push({ id: 'face', title: 'Face Care Profile', desc: 'Your skin type and facial care goals.' });
    }
    if (hasAll || cats.includes('Hair Care')) {
      steps.push({ id: 'hair', title: 'Hair Care Profile', desc: 'Your hair, scalp type, and hair concerns.' });
    }
    if (hasAll || cats.includes('Body Care')) {
      steps.push({ id: 'body', title: 'Body Care Profile', desc: 'Your body skin type and care goals.' });
    }
    steps.push({
      id: 'budget',
      title: 'Budget & Brand Preferences',
      desc: 'Choose your budget range, preferred brands, and product gender preference.',
    });
    steps.push({
      id: 'additional',
      title: 'Additional Preferences',
      desc: 'Optional notes stored for future personalized recommendations.',
    });
    steps.push({
      id: 'review',
      title: 'Review & Save Profile',
      desc: 'Review your answers before saving your GlowNest profile.',
    });
    return steps;
  }, [form.preferredCategories]);

  const safeStepIndex = Math.min(currentStepIndex, activeSteps.length - 1);
  const currentStep = activeSteps[safeStepIndex];
  const progressPercent = Math.round(((safeStepIndex + 1) / activeSteps.length) * 100);

  const toggleArrayValue = (field, value, exclusiveValues = []) => {
    setForm((prev) => {
      const current = prev[field] || [];
      if (current.includes(value)) {
        return { ...prev, [field]: current.filter((v) => v !== value) };
      }
      if (exclusiveValues.includes(value)) {
        return { ...prev, [field]: [value] };
      }
      const cleaned = current.filter((v) => !exclusiveValues.includes(v));
      return { ...prev, [field]: [...cleaned, value] };
    });
  };

  const handleBudgetPresetSelect = (preset) => {
    setForm((prev) => ({
      ...prev,
      budgetPreset: preset.id,
      minBudget: preset.id === 'custom' ? prev.minBudget : preset.min ?? '',
      maxBudget: preset.id === 'custom' ? prev.maxBudget : preset.max ?? '',
    }));
  };

  const validateCurrentStep = () => {
    setErrorMessage('');
    if (currentStep.id === 'basic' && form.age !== '') {
      const numAge = Number(form.age);
      if (!Number.isInteger(numAge) || numAge < 10 || numAge > 120) {
        setErrorMessage('Please enter a valid age between 10 and 120.');
        return false;
      }
    }
    if (currentStep.id === 'budget') {
      const minVal = form.minBudget === '' ? null : Number(form.minBudget);
      const maxVal = form.maxBudget === '' ? null : Number(form.maxBudget);
      if ((minVal !== null && minVal < 0) || (maxVal !== null && maxVal < 0)) {
        setErrorMessage('Budget values cannot be negative.');
        return false;
      }
      if (minVal !== null && maxVal !== null && minVal > maxVal) {
        setErrorMessage('Minimum budget cannot exceed maximum budget.');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    setStatusMessage('');
    setCurrentStepIndex((prev) => Math.min(activeSteps.length - 1, prev + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePrev = () => {
    setErrorMessage('');
    setStatusMessage('');
    setCurrentStepIndex((prev) => Math.max(0, prev - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSave = async (markCompleted) => {
    if (!validateCurrentStep() || isSaving) return;
    setIsSaving(true);
    setErrorMessage('');
    setStatusMessage('');

    try {
      const payload = {
        ...form,
        age: form.age === '' ? null : Number(form.age),
        minBudget: form.minBudget === '' ? null : Number(form.minBudget),
        maxBudget: form.maxBudget === '' ? null : Number(form.maxBudget),
        markCompleted,
      };
      const res = await saveUserProfile(payload);
      setProfileCompleted(Boolean(res.profile?.profileCompleted));

      if (markCompleted) {
        setStatusMessage('Profile saved successfully! Redirecting to your home page...');
        setTimeout(() => navigate('/dashboard', { replace: true }), 900);
      } else {
        setStatusMessage(
          `Progress saved (${res.profile?.completionPercentage ?? 0}% complete). You can continue anytime.`
        );
      }
    } catch (err) {
      setErrorMessage(err?.message || 'Unable to save profile right now.');
    } finally {
      setIsSaving(false);
    }
  };

  const faceProductOptions = useMemo(
    () => mergeUnique(DEFAULT_FACE_PRODUCTS, dbSubcategories.face),
    [dbSubcategories.face]
  );
  const hairProductOptions = useMemo(
    () => mergeUnique(DEFAULT_HAIR_PRODUCTS, dbSubcategories.hair),
    [dbSubcategories.hair]
  );
  const bodyProductOptions = useMemo(
    () => mergeUnique(DEFAULT_BODY_PRODUCTS, dbSubcategories.body),
    [dbSubcategories.body]
  );

  const jumpToStepId = (stepId) => {
    const idx = activeSteps.findIndex((s) => s.id === stepId);
    if (idx !== -1) {
      setCurrentStepIndex(idx);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <UserLayout profileCompleted={profileCompleted}>
      <div className="container profile-container">
        <div className="profile-page-header">
          <div>
            <Link to="/dashboard/profile" className="catalogue-breadcrumb">
              &larr; Back to My Profile
            </Link>
            <h1 className="profile-page-title">Personal Care Profile Questionnaire</h1>
            <p className="profile-page-subtitle">
              Answer the relevant sections to personalize your GlowNest product discovery.
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="user-loading-box" role="status">
            <div className="catalogue-spinner" aria-hidden="true" />
            <p>Loading your questionnaire...</p>
          </div>
        ) : (
          <div className="questionnaire-shell">
            {/* Top Progress Bar & Step Indicators */}
            <div className="questionnaire-progress-header">
              <div className="questionnaire-step-meta">
                <span className="questionnaire-step-badge">
                  Step {safeStepIndex + 1} of {activeSteps.length}
                </span>
                <div className="questionnaire-step-pills" aria-label="Questionnaire steps">
                  {activeSteps.map((step, idx) => (
                    <button
                      key={step.id}
                      type="button"
                      className={`questionnaire-step-dot ${
                        idx === safeStepIndex
                          ? 'is-current'
                          : idx < safeStepIndex
                          ? 'is-visited'
                          : ''
                      }`}
                      onClick={() => setCurrentStepIndex(idx)}
                      title={step.title}
                      aria-label={`Go to ${step.title}`}
                    >
                      {idx + 1}
                    </button>
                  ))}
                </div>
              </div>

              <div className="user-progress-track" aria-hidden="true">
                <div className="user-progress-fill" style={{ width: `${progressPercent}%` }} />
              </div>

              <div>
                <h2 className="questionnaire-step-title">{currentStep.title}</h2>
                <p className="questionnaire-step-desc">{currentStep.desc}</p>
              </div>
            </div>

            {errorMessage && (
              <div className="auth-alert auth-alert-error" role="alert">
                <span>{errorMessage}</span>
              </div>
            )}

            {statusMessage && (
              <div className="auth-alert auth-alert-success" role="status">
                <span>{statusMessage}</span>
              </div>
            )}

            {/* Dynamic Step Content */}
            <div className="questionnaire-body">
              {currentStep.id === 'basic' && (
                <>
                  <div className="q-input-grid">
                    <div className="q-group">
                      <label htmlFor="q-full-name" className="q-label">
                        Full Name
                      </label>
                      <input
                        id="q-full-name"
                        type="text"
                        className="q-input"
                        placeholder="Enter your full name"
                        value={form.fullName}
                        onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                      />
                    </div>

                    <div className="q-group">
                      <label htmlFor="q-age" className="q-label">
                        Age
                      </label>
                      <input
                        id="q-age"
                        type="number"
                        min="10"
                        max="120"
                        className="q-input"
                        placeholder="Enter your age"
                        value={form.age}
                        onChange={(e) => setForm((p) => ({ ...p, age: e.target.value }))}
                      />
                    </div>
                  </div>

                  <div className="q-group">
                    <label htmlFor="q-email" className="q-label">
                      Email Address
                    </label>
                    <input
                      id="q-email"
                      type="email"
                      className="q-input"
                      value={user?.email || ''}
                      readOnly
                    />
                    <span className="q-helper">
                      Your registered account email is read-only.
                    </span>
                  </div>

                  <div className="q-group">
                    <span className="q-label">Gender</span>
                    <div className="q-options-grid">
                      {GENDER_OPTIONS.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          className={`q-option-card ${form.gender === opt ? 'is-selected' : ''}`}
                          onClick={() => setForm((p) => ({ ...p, gender: opt }))}
                          aria-pressed={form.gender === opt}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {currentStep.id === 'categories' && (
                <div className="q-group">
                  <span className="q-label">
                    Which personal care concerns would you like to focus on?
                  </span>
                  <span className="q-helper">
                    Select one or more categories. Only relevant product sections will be shown next.
                  </span>
                  <div className="q-options-grid">
                    {CATEGORY_OPTIONS.map((cat) => {
                      const selected = form.preferredCategories.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          className={`q-option-card ${selected ? 'is-selected' : ''}`}
                          onClick={() =>
                            toggleArrayValue('preferredCategories', cat, ['All Categories'])
                          }
                          aria-pressed={selected}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {currentStep.id === 'face' && (
                <>
                  <div className="q-group">
                    <span className="q-label">What is your skin type?</span>
                    <div className="q-options-grid">
                      {FACE_SKIN_TYPES.map((type) => (
                        <button
                          key={type}
                          type="button"
                          className={`q-option-card ${
                            form.faceSkinType === type ? 'is-selected' : ''
                          }`}
                          onClick={() => setForm((p) => ({ ...p, faceSkinType: type }))}
                          aria-pressed={form.faceSkinType === type}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="q-group">
                    <span className="q-label">What are your primary skin concerns?</span>
                    <div className="q-chips-wrap">
                      {FACE_CONCERNS.map((concern) => {
                        const selected = form.faceConcerns.includes(concern);
                        return (
                          <button
                            key={concern}
                            type="button"
                            className={`q-chip ${selected ? 'is-selected' : ''}`}
                            onClick={() =>
                              toggleArrayValue('faceConcerns', concern, ['No specific concern'])
                            }
                            aria-pressed={selected}
                          >
                            {concern}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="q-group">
                    <span className="q-label">Which face care products are you interested in?</span>
                    <div className="q-chips-wrap">
                      {faceProductOptions.map((sub) => {
                        const selected = form.preferredFaceProducts.includes(sub);
                        return (
                          <button
                            key={sub}
                            type="button"
                            className={`q-chip ${selected ? 'is-selected' : ''}`}
                            onClick={() => toggleArrayValue('preferredFaceProducts', sub)}
                            aria-pressed={selected}
                          >
                            {sub}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {currentStep.id === 'hair' && (
                <>
                  <div className="q-group">
                    <span className="q-label">What is your hair type?</span>
                    <div className="q-options-grid">
                      {HAIR_TYPES.map((type) => (
                        <button
                          key={type}
                          type="button"
                          className={`q-option-card ${form.hairType === type ? 'is-selected' : ''}`}
                          onClick={() => setForm((p) => ({ ...p, hairType: type }))}
                          aria-pressed={form.hairType === type}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="q-group">
                    <span className="q-label">What is your scalp type?</span>
                    <div className="q-options-grid">
                      {SCALP_TYPES.map((type) => (
                        <button
                          key={type}
                          type="button"
                          className={`q-option-card ${
                            form.scalpType === type ? 'is-selected' : ''
                          }`}
                          onClick={() => setForm((p) => ({ ...p, scalpType: type }))}
                          aria-pressed={form.scalpType === type}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="q-group">
                    <span className="q-label">What are your primary hair concerns?</span>
                    <div className="q-chips-wrap">
                      {HAIR_CONCERNS.map((concern) => {
                        const selected = form.hairConcerns.includes(concern);
                        return (
                          <button
                            key={concern}
                            type="button"
                            className={`q-chip ${selected ? 'is-selected' : ''}`}
                            onClick={() =>
                              toggleArrayValue('hairConcerns', concern, ['No specific concern'])
                            }
                            aria-pressed={selected}
                          >
                            {concern}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="q-group">
                    <span className="q-label">Which hair care products are you interested in?</span>
                    <div className="q-chips-wrap">
                      {hairProductOptions.map((sub) => {
                        const selected = form.preferredHairProducts.includes(sub);
                        return (
                          <button
                            key={sub}
                            type="button"
                            className={`q-chip ${selected ? 'is-selected' : ''}`}
                            onClick={() => toggleArrayValue('preferredHairProducts', sub)}
                            aria-pressed={selected}
                          >
                            {sub}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {currentStep.id === 'body' && (
                <>
                  <div className="q-group">
                    <span className="q-label">What is your body skin type?</span>
                    <div className="q-options-grid">
                      {BODY_SKIN_TYPES.map((type) => (
                        <button
                          key={type}
                          type="button"
                          className={`q-option-card ${
                            form.bodySkinType === type ? 'is-selected' : ''
                          }`}
                          onClick={() => setForm((p) => ({ ...p, bodySkinType: type }))}
                          aria-pressed={form.bodySkinType === type}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="q-group">
                    <span className="q-label">What are your primary body care concerns?</span>
                    <div className="q-chips-wrap">
                      {BODY_CONCERNS.map((concern) => {
                        const selected = form.bodyConcerns.includes(concern);
                        return (
                          <button
                            key={concern}
                            type="button"
                            className={`q-chip ${selected ? 'is-selected' : ''}`}
                            onClick={() =>
                              toggleArrayValue('bodyConcerns', concern, ['No specific concern'])
                            }
                            aria-pressed={selected}
                          >
                            {concern}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="q-group">
                    <span className="q-label">Which body care products are you interested in?</span>
                    <div className="q-chips-wrap">
                      {bodyProductOptions.map((sub) => {
                        const selected = form.preferredBodyProducts.includes(sub);
                        return (
                          <button
                            key={sub}
                            type="button"
                            className={`q-chip ${selected ? 'is-selected' : ''}`}
                            onClick={() => toggleArrayValue('preferredBodyProducts', sub)}
                            aria-pressed={selected}
                          >
                            {sub}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {currentStep.id === 'budget' && (
                <>
                  <div className="q-group">
                    <span className="q-label">What is your preferred budget per product?</span>
                    <div className="q-options-grid">
                      {BUDGET_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          className={`q-option-card ${
                            form.budgetPreset === preset.id ? 'is-selected' : ''
                          }`}
                          onClick={() => handleBudgetPresetSelect(preset)}
                          aria-pressed={form.budgetPreset === preset.id}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>

                    {form.budgetPreset === 'custom' && (
                      <div className="q-input-grid" style={{ marginTop: '0.65rem' }}>
                        <div className="q-group">
                          <label htmlFor="q-min-budget" className="q-label">
                            Minimum Budget (₹)
                          </label>
                          <input
                            id="q-min-budget"
                            type="number"
                            min="0"
                            className="q-input"
                            placeholder="e.g. 150"
                            value={form.minBudget}
                            onChange={(e) => setForm((p) => ({ ...p, minBudget: e.target.value }))}
                          />
                        </div>
                        <div className="q-group">
                          <label htmlFor="q-max-budget" className="q-label">
                            Maximum Budget (₹)
                          </label>
                          <input
                            id="q-max-budget"
                            type="number"
                            min="0"
                            className="q-input"
                            placeholder="e.g. 800"
                            value={form.maxBudget}
                            onChange={(e) => setForm((p) => ({ ...p, maxBudget: e.target.value }))}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="q-group">
                    <span className="q-label">Do you have any preferred brands?</span>
                    <span className="q-helper">
                      Loaded dynamically from the GlowNest product database.
                    </span>
                    <div className="q-chips-wrap">
                      {['No Brand Preference', ...dbBrands].map((brand) => {
                        const selected = form.preferredBrands.includes(brand);
                        return (
                          <button
                            key={brand}
                            type="button"
                            className={`q-chip ${selected ? 'is-selected' : ''}`}
                            onClick={() =>
                              toggleArrayValue('preferredBrands', brand, ['No Brand Preference'])
                            }
                            aria-pressed={selected}
                          >
                            {brand}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="q-group">
                    <span className="q-label">Do you have a product gender preference?</span>
                    <div className="q-options-grid">
                      {PRODUCT_GENDER_PREFS.map((pref) => (
                        <button
                          key={pref}
                          type="button"
                          className={`q-option-card ${
                            form.productGenderPreference === pref ? 'is-selected' : ''
                          }`}
                          onClick={() =>
                            setForm((p) => ({ ...p, productGenderPreference: pref }))
                          }
                          aria-pressed={form.productGenderPreference === pref}
                        >
                          {pref}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {currentStep.id === 'additional' && (
                <>
                  <div className="q-disclaimer-box" role="note">
                    These preferences are stored for future personalization. The current product dataset does not include full ingredient lists or allergy certifications, and GlowNest does not provide medical diagnoses or safety guarantees.
                  </div>

                  <div className="q-input-grid">
                    <div className="q-group">
                      <label htmlFor="q-allergies" className="q-label">
                        Known Ingredient Allergies (Optional)
                      </label>
                      <input
                        id="q-allergies"
                        type="text"
                        className="q-input"
                        placeholder="e.g. Essential oils, Salicylic acid"
                        value={form.allergies}
                        onChange={(e) => setForm((p) => ({ ...p, allergies: e.target.value }))}
                      />
                    </div>

                    <div className="q-group">
                      <label htmlFor="q-avoid" className="q-label">
                        Ingredients You Want to Avoid (Optional)
                      </label>
                      <input
                        id="q-avoid"
                        type="text"
                        className="q-input"
                        placeholder="e.g. Alcohol, Mineral oil"
                        value={form.avoidIngredients}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, avoidIngredients: e.target.value }))
                        }
                      />
                    </div>
                  </div>

                  <div className="q-group">
                    <span className="q-label">Optional Product Preferences</span>
                    <div className="q-options-grid">
                      {ADDITIONAL_PREF_OPTIONS.map((opt) => {
                        const checked = Boolean(form.additionalPreferences?.[opt.key]);
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            className={`q-option-card ${checked ? 'is-selected' : ''}`}
                            onClick={() =>
                              setForm((p) => ({
                                ...p,
                                additionalPreferences: {
                                  ...p.additionalPreferences,
                                  [opt.key]: !checked,
                                },
                              }))
                            }
                            aria-pressed={checked}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="q-group">
                    <label htmlFor="q-extra-notes" className="q-label">
                      Is there anything else you would like us to know about your personal care needs?
                    </label>
                    <textarea
                      id="q-extra-notes"
                      rows="3"
                      className="q-textarea"
                      placeholder="Share any additional goals or routine preferences (optional)..."
                      value={form.additionalRequirements}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, additionalRequirements: e.target.value }))
                      }
                    />
                  </div>
                </>
              )}

              {currentStep.id === 'review' && (
                <div className="q-review-list">
                  <div className="q-review-item">
                    <div className="q-review-head">
                      <strong>Basic Information</strong>
                      <button
                        type="button"
                        className="q-review-edit-btn"
                        onClick={() => jumpToStepId('basic')}
                      >
                        Edit
                      </button>
                    </div>
                    <p>
                      Name: {form.fullName || 'Not provided'} &middot; Age:{' '}
                      {form.age || 'Not provided'} &middot; Gender: {form.gender || 'Not provided'}
                    </p>
                  </div>

                  <div className="q-review-item">
                    <div className="q-review-head">
                      <strong>Selected Categories</strong>
                      <button
                        type="button"
                        className="q-review-edit-btn"
                        onClick={() => jumpToStepId('categories')}
                      >
                        Edit
                      </button>
                    </div>
                    <p>
                      {form.preferredCategories.length > 0
                        ? form.preferredCategories.join(', ')
                        : 'None selected'}
                    </p>
                  </div>

                  {activeSteps.some((s) => s.id === 'face') && (
                    <div className="q-review-item">
                      <div className="q-review-head">
                        <strong>Face Care Profile</strong>
                        <button
                          type="button"
                          className="q-review-edit-btn"
                          onClick={() => jumpToStepId('face')}
                        >
                          Edit
                        </button>
                      </div>
                      <p>
                        Skin Type: {form.faceSkinType || 'Not specified'} &middot; Concerns:{' '}
                        {form.faceConcerns.join(', ') || 'None'} &middot; Products:{' '}
                        {form.preferredFaceProducts.join(', ') || 'None'}
                      </p>
                    </div>
                  )}

                  {activeSteps.some((s) => s.id === 'hair') && (
                    <div className="q-review-item">
                      <div className="q-review-head">
                        <strong>Hair Care Profile</strong>
                        <button
                          type="button"
                          className="q-review-edit-btn"
                          onClick={() => jumpToStepId('hair')}
                        >
                          Edit
                        </button>
                      </div>
                      <p>
                        Hair Type: {form.hairType || 'Not specified'} &middot; Scalp Type:{' '}
                        {form.scalpType || 'Not specified'} &middot; Concerns:{' '}
                        {form.hairConcerns.join(', ') || 'None'} &middot; Products:{' '}
                        {form.preferredHairProducts.join(', ') || 'None'}
                      </p>
                    </div>
                  )}

                  {activeSteps.some((s) => s.id === 'body') && (
                    <div className="q-review-item">
                      <div className="q-review-head">
                        <strong>Body Care Profile</strong>
                        <button
                          type="button"
                          className="q-review-edit-btn"
                          onClick={() => jumpToStepId('body')}
                        >
                          Edit
                        </button>
                      </div>
                      <p>
                        Body Skin Type: {form.bodySkinType || 'Not specified'} &middot; Concerns:{' '}
                        {form.bodyConcerns.join(', ') || 'None'} &middot; Products:{' '}
                        {form.preferredBodyProducts.join(', ') || 'None'}
                      </p>
                    </div>
                  )}

                  <div className="q-review-item">
                    <div className="q-review-head">
                      <strong>Budget, Brands &amp; Gender Preference</strong>
                      <button
                        type="button"
                        className="q-review-edit-btn"
                        onClick={() => jumpToStepId('budget')}
                      >
                        Edit
                      </button>
                    </div>
                    <p>
                      Budget:{' '}
                      {form.budgetPreset === 'no_restriction'
                        ? 'No restriction'
                        : form.minBudget !== '' || form.maxBudget !== ''
                        ? `₹${form.minBudget || 0} – ${form.maxBudget ? `₹${form.maxBudget}` : 'Any'}`
                        : 'Not set'}{' '}
                      &middot; Brands: {form.preferredBrands.join(', ') || 'No preference'} &middot;{' '}
                      Product Gender: {form.productGenderPreference || 'No preference'}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Navigation & Save Actions */}
            <div className="questionnaire-actions">
              <div>
                {safeStepIndex > 0 && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={handlePrev}
                    disabled={isSaving}
                  >
                    Previous
                  </button>
                )}
              </div>

              <div className="questionnaire-actions-right">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => handleSave(false)}
                  disabled={isSaving}
                >
                  {isSaving ? 'Saving...' : 'Save'}
                </button>

                {safeStepIndex < activeSteps.length - 1 ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleNext}
                    disabled={isSaving}
                  >
                    Next
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => handleSave(true)}
                    disabled={isSaving}
                  >
                    {isSaving ? 'Saving Profile...' : 'Save Profile'}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </UserLayout>
  );
}
