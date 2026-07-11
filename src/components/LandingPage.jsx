import React from 'react';
import { Sparkles, Calendar, TrendingUp, Music, ArrowRight, Code } from 'lucide-react';

export default function LandingPage({ onStartJourney, onOpenSettings }) {
  return (
    <div className="landing-container animate-fade-in">
      
      {/* Hero Section */}
      <section className="hero-section">
        <span className="hero-tagline">PassionPath</span>
        <h2 className="hero-title">
          Turn your <span className="gradient-text-rainbow">passion</span> into progress.
        </h2>
        <p className="hero-desc">
          AI helps you transform your dreams into structured, achievable milestones. 
          Instead of tracking plain tasks, preserve why you care and watch your story unfold.
        </p>
        <div className="cta-group">
          <button className="btn-primary" onClick={onStartJourney}>
            Start My Journey
            <ArrowRight size={18} style={{ marginLeft: '8px' }} />
          </button>
          <button className="btn-secondary" onClick={onOpenSettings}>
            Voice Settings
          </button>
        </div>
      </section>

      {/* Featured Journey (Dashboard Preview) */}
      <div className="featured-journey-wrapper">
        <p className="featured-header">Featured Journey Preview</p>
        <div className="featured-card glass glass-card-glow-indigo">
          <div className="featured-top">
            <div className="featured-details">
              <h4>Programming</h4>
              <p>Goal: Become a Software Engineer</p>
            </div>
            <div className="category-tag">Technology</div>
          </div>
          
          <div style={{ margin: '16px 0' }}>
            <div className="progress-bar-container">
              <div className="progress-bar-fill" style={{ width: '78%', background: 'linear-gradient(90deg, #6366f1, #8b5cf6)' }}></div>
            </div>
            <div className="progress-bar-label">
              <span>Overall Progress</span>
              <span>78%</span>
            </div>
          </div>

          <p className="cover-why" style={{ fontSize: '13px', margin: '14px 0' }}>
            "Programming changed my life. I hope one day I can build products that solve real-world problems and help people."
          </p>

          <div className="featured-milestone">
            <div className="featured-milestone-text">
              <span>Current Milestone</span>
              <span>React Components & State Management</span>
            </div>
            <span className="category-tag" style={{ background: 'rgba(99,102,241,0.15)', borderColor: 'rgba(99,102,241,0.3)' }}>
              Month 3
            </span>
          </div>
        </div>
      </div>

      {/* How it Works Section */}
      <section style={{ marginTop: '100px' }}>
        <h3 style={{ fontSize: '28px', marginBottom: '40px' }} className="gradient-text-indigo">
          How It Works
        </h3>
        
        <div className="features-grid">
          <div className="feature-card glass">
            <div className="feature-icon-wrapper" style={{ background: 'rgba(244, 63, 94, 0.1)', color: 'var(--color-rose)' }}>
              ❤️
            </div>
            <h3>1. Discover</h3>
            <p>Define what gets you excited to wake up. Capture the emotional "why" behind your aspirations.</p>
          </div>

          <div className="feature-card glass">
            <div className="feature-icon-wrapper" style={{ background: 'rgba(99, 102, 241, 0.1)', color: 'var(--color-indigo)' }}>
              <Sparkles size={20} />
            </div>
            <h3>2. Plan</h3>
            <p>Our AI coach generates a custom, empathetic roadmap of milestones tailored to your story.</p>
          </div>

          <div className="feature-card glass">
            <div className="feature-icon-wrapper" style={{ background: 'rgba(6, 182, 212, 0.1)', color: 'var(--color-cyan)' }}>
              <TrendingUp size={20} />
            </div>
            <h3>3. Grow</h3>
            <p>Log your weekly progress, track streaks, and note challenges in a interactive contribution grid.</p>
          </div>

          <div className="feature-card glass">
            <div className="feature-icon-wrapper" style={{ background: 'rgba(16, 185, 129, 0.1)', color: 'var(--color-emerald)' }}>
              <Music size={20} />
            </div>
            <h3>4. Celebrate</h3>
            <p>Receive AI-driven reflections and generate custom synthesized voice audio recaps of your journey.</p>
          </div>
        </div>
      </section>

    </div>
  );
}