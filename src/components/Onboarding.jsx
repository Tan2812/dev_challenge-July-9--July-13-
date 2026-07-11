import React, { useState, useEffect } from 'react';
import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react';

const CATEGORIES = [
  { id: 'Technology', label: 'Coding & Tech', icon: '💻' },
  { id: 'Photography', label: 'Photography', icon: '📷' },
  { id: 'Music', label: 'Music & Instruments', icon: '🎸' },
  { id: 'Culinary', label: 'Culinary Arts', icon: '🍳' },
  { id: 'Art', label: 'Drawing & Art', icon: '🎨' },
  { id: 'Writing', label: 'Writing & Books', icon: '📚' },
  { id: 'Sports', label: 'Sports & Football', icon: '⚽' },
  { id: 'Fitness', label: 'Health & Fitness', icon: '🏃' },
  { id: 'Other', label: 'Other Obsession', icon: '🌟' }
];

const COVERS = [
  { id: 'indigo', name: 'Cosmic Indigo', style: 'linear-gradient(135deg, rgba(99, 102, 241, 0.18) 0%, rgba(139, 92, 246, 0.18) 100%)', border: 'rgba(99, 102, 241, 0.4)' },
  { id: 'rose', name: 'Crimson Rose', style: 'linear-gradient(135deg, rgba(244, 63, 94, 0.18) 0%, rgba(236, 72, 153, 0.18) 100%)', border: 'rgba(244, 63, 94, 0.4)' },
  { id: 'cyan', name: 'Cyber Cyan', style: 'linear-gradient(135deg, rgba(6, 182, 212, 0.18) 0%, rgba(59, 130, 246, 0.18) 100%)', border: 'rgba(6, 182, 212, 0.4)' },
  { id: 'emerald', name: 'Emerald Teal', style: 'linear-gradient(135deg, rgba(16, 185, 129, 0.18) 0%, rgba(6, 182, 212, 0.18) 100%)', border: 'rgba(16, 185, 129, 0.4)' },
  { id: 'sunset', name: 'Sunset Amber', style: 'linear-gradient(135deg, rgba(245, 158, 11, 0.18) 0%, rgba(244, 63, 94, 0.18) 100%)', border: 'rgba(245, 158, 11, 0.4)' }
];

const LOADING_QUOTES = [
  "Mapping out your milestones...",
  "Consulting the AI passion coach...",
  "Structuring your roadmap for success...",
  "Remember: every expert was once a beginner.",
  "Your dream is valid. Designing the paths...",
  "Connecting coordinates of passion and progress..."
];

export default function Onboarding({ onGenerate, onCancel }) {
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Technology');
  const [dream, setDream] = useState('');
  const [why, setWhy] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [coverTheme, setCoverTheme] = useState('indigo');
  const [isLoading, setIsLoading] = useState(false);
  const [quoteIndex, setQuoteIndex] = useState(0);

  useEffect(() => {
    let interval;
    if (isLoading) {
      interval = setInterval(() => {
        setQuoteIndex((prev) => (prev + 1) % LOADING_QUOTES.length);
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [isLoading]);

  const handleNext = () => {
    if (step < 3) setStep(step + 1);
  };

  const handleBack = () => {
    if (step > 1) setStep(step - 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    const selectedCover = COVERS.find(c => c.id === coverTheme);
    await onGenerate({
      name: name || 'My Secret Passion',
      category,
      dream: dream || 'Master this skill',
      why: why || 'It matters to me.',
      targetDate: targetDate || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      coverStyle: selectedCover.style,
      coverBorder: selectedCover.border
    });
    setIsLoading(false);
  };

  if (isLoading) {
    return (
      <div className="loading-journey-container animate-fade-in">
        <div className="spinner"></div>
        <h3 className="gradient-text-indigo" style={{ fontSize: '24px' }}>
          Generating Your AI Roadmap
        </h3>
        <p className="loading-quote">"{LOADING_QUOTES[quoteIndex]}"</p>
      </div>
    );
  }

  return (
    <div className="onboarding-container animate-fade-in">
      <div className="onboarding-card glass">
        
        {/* Step Indicator */}
        <div className="onboarding-progress">
          <div className={`step-indicator ${step >= 1 ? 'active' : ''} ${step > 1 ? 'completed' : ''}`}>1</div>
          <div className={`step-indicator ${step >= 2 ? 'active' : ''} ${step > 2 ? 'completed' : ''}`}>2</div>
          <div className={`step-indicator ${step >= 3 ? 'active' : ''} ${step > 3 ? 'completed' : ''}`}>3</div>
        </div>

        <form onSubmit={handleSubmit}>
          {step === 1 && (
            <div className="animate-fade-in">
              <h3 className="step-title">What are you passionate about?</h3>
              <p className="step-subtitle">Name your passion and choose a category that fits best.</p>
              
              <div className="form-group">
                <label htmlFor="passion-name">My Passion Is...</label>
                <input
                  id="passion-name"
                  type="text"
                  placeholder="e.g. Photography, Piano, Web Development, football..."
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="glass-input"
                  required
                  autoFocus
                />
              </div>

              <div className="form-group">
                <label>Select Category</label>
                <div className="category-picker-grid">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      className={`category-picker-btn ${category === cat.id ? 'selected' : ''}`}
                      onClick={() => setCategory(cat.id)}
                    >
                      <span style={{ fontSize: '22px' }}>{cat.icon}</span>
                      <span>{cat.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="animate-fade-in">
              <h3 className="step-title">Tell Your Story</h3>
              <p className="step-subtitle">Define your dream and capture the emotional spark that drives you.</p>

              <div className="form-group">
                <label htmlFor="passion-dream">My Dream Vision</label>
                <input
                  id="passion-dream"
                  type="text"
                  placeholder="e.g. I want to build apps that improve lives, Become a professional pianist..."
                  value={dream}
                  onChange={(e) => setDream(e.target.value)}
                  className="glass-input"
                  required
                  autoFocus
                />
                <p className="field-hint">Your ultimate destination or major milestone.</p>
              </div>

              <div className="form-group">
                <label htmlFor="passion-why">Why does this matter to you?</label>
                <textarea
                  id="passion-why"
                  placeholder="e.g. Coding changed my life. Photography lets me preserve memories..."
                  value={why}
                  onChange={(e) => setWhy(e.target.value)}
                  className="glass-textarea"
                  required
                />
                <p className="field-hint">This emotional "why" helps the AI understand your obsession.</p>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="animate-fade-in">
              <h3 className="step-title">Design Your Experience</h3>
              <p className="step-subtitle">Choose when you want to achieve your dream and set your visual theme.</p>

              <div className="form-group">
                <label htmlFor="passion-date">Target Achievement Date</label>
                <input
                  id="passion-date"
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="glass-input"
                  required
                />
              </div>

              <div className="form-group">
                <label>Card Cover Theme</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {COVERS.map((cov) => (
                    <button
                      key={cov.id}
                      type="button"
                      className={`btn-secondary ${coverTheme === cov.id ? 'glass-card-glow-indigo' : ''}`}
                      style={{
                        background: cov.style,
                        border: `1px solid ${coverTheme === cov.id ? 'var(--color-indigo)' : 'rgba(255,255,255,0.06)'}`,
                        flexGrow: 1,
                        padding: '10px 14px'
                      }}
                      onClick={() => setCoverTheme(cov.id)}
                    >
                      {cov.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="onboarding-actions">
            {step > 1 ? (
              <button type="button" className="btn-secondary flex-center" onClick={handleBack}>
                <ArrowLeft size={16} style={{ marginRight: '6px' }} />
                Back
              </button>
            ) : (
              <button type="button" className="btn-secondary" onClick={onCancel}>
                Cancel
              </button>
            )}

            {step < 3 ? (
              <button
                type="button"
                className="btn-primary flex-center"
                onClick={handleNext}
                disabled={step === 1 && !name.trim() || step === 2 && (!dream.trim() || !why.trim())}
              >
                Continue
                <ArrowRight size={16} style={{ marginLeft: '6px' }} />
              </button>
            ) : (
              <button
                type="submit"
                className="btn-primary flex-center"
                style={{ background: 'linear-gradient(135deg, var(--color-indigo) 0%, var(--color-pink) 100%)' }}
                disabled={!targetDate}
              >
                <Sparkles size={16} style={{ marginRight: '6px' }} />
                Generate Journey
              </button>
            )}
          </div>
        </form>

      </div>
    </div>
  );
}
