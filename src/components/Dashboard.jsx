import React, { useState } from 'react';
import { Sparkles, Calendar, Award, Flame, Smile, PenTool, BrainCircuit, RefreshCw, Trash2 } from 'lucide-react';
import confetti from 'canvas-confetti';
import VoiceStoryPlayer from './VoiceStoryPlayer';
import { generateReflection } from '../utils/ai';

export default function Dashboard({ passion, onReset, onUpdatePassion }) {
  const { name, category, dream, why, targetDate, coverStyle, coverBorder, roadmap, checkIns = [], completedMilestones = [] } = passion;
  const [mood, setMood] = useState(4); // default happy
  const [accomplishments, setAccomplishments] = useState('');
  const [challenges, setChallenges] = useState('');
  const [isGeneratingReflection, setIsGeneratingReflection] = useState(false);
  const [currentReflection, setCurrentReflection] = useState(passion.reflection || '');

  // Calculate statistics
  const totalMilestones = roadmap.months.reduce((acc, month) => acc + month.milestones.length, 0);
  const completedCount = completedMilestones.length;
  const progressPercent = totalMilestones > 0 ? Math.round((completedCount / totalMilestones) * 100) : 0;
  
  // Calculate Passion Score (combination of progress, streak, and logs)
  const streak = passion.streak || 1;
  const passionScore = Math.min(100, Math.round((progressPercent * 0.6) + (streak * 2) + (checkIns.length * 5)));

  // Generate GitHub-style grid data (fixed size for clean layout)
  // Let's create a 5-row by 12-column grid representing the last 60 days
  const gridCellsCount = 60;
  
  // Prepopulate activity levels based on checkIns and completedMilestones
  const activityCells = Array.from({ length: gridCellsCount }, (_, i) => {
    // Generate some mock historical active days to make it look active initially, plus real additions
    let level = 0;
    if (i < checkIns.length + completedCount) {
      level = (i % 3) + 1; // Level 1, 2, or 3
    } else if (i === checkIns.length + completedCount) {
      level = 4; // High activity highlight
    }
    return { id: i, level };
  });

  const handleMilestoneToggle = (monthIndex, milestoneIndex) => {
    const milestoneId = `${monthIndex}-${milestoneIndex}`;
    let updatedCompleted = [...completedMilestones];
    
    if (updatedCompleted.includes(milestoneId)) {
      updatedCompleted = updatedCompleted.filter(id => id !== milestoneId);
    } else {
      updatedCompleted.push(milestoneId);
      
      // Trigger premium micro-animation confetti
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.8 },
        colors: ['#6366f1', '#ec4899', '#10b981', '#f59e0b']
      });
    }

    // Increment streak on milestone check
    const newStreak = updatedCompleted.length > completedMilestones.length ? streak + 1 : Math.max(1, streak);

    onUpdatePassion({
      ...passion,
      completedMilestones: updatedCompleted,
      streak: newStreak
    });
  };

  const handleCheckInSubmit = (e) => {
    e.preventDefault();
    if (!accomplishments.trim() && !challenges.trim()) return;

    const newCheckIn = {
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      mood,
      accomplishments: accomplishments.trim(),
      challenges: challenges.trim()
    };

    const updatedCheckIns = [newCheckIn, ...checkIns];
    
    onUpdatePassion({
      ...passion,
      checkIns: updatedCheckIns,
      streak: streak + 1 // Increment streak on checkin
    });

    setAccomplishments('');
    setChallenges('');

    // Highlight action
    confetti({
      particleCount: 30,
      spread: 30,
      origin: { y: 0.8 },
      colors: ['#06b6d4', '#10b981']
    });
  };

  const handleGenerateReflection = async () => {
    if (checkIns.length === 0) {
      alert("Please complete at least one Weekly Check-in first so the AI Coach has context to reflect on!");
      return;
    }

    setIsGeneratingReflection(true);
    try {
      const latestCheckIn = checkIns[0];
      const reflectionText = await generateReflection(passion, latestCheckIn);
      setCurrentReflection(reflectionText);
      
      onUpdatePassion({
        ...passion,
        reflection: reflectionText
      });
    } catch (error) {
      console.error(error);
      alert("Could not generate reflection. Please verify your Gemini API key.");
    } finally {
      setIsGeneratingReflection(false);
    }
  };

  const getMoodEmoji = (moodScale) => {
    return ["😟", "😐", "🙂", "😊", "😁"][moodScale - 1] || "😐";
  };

  return (
    <div className="dashboard-container animate-fade-in">
      
      {/* Cover Card */}
      <div 
        className="dashboard-cover" 
        style={{ 
          '--cover-gradient': coverStyle,
          border: `1px solid ${coverBorder || 'var(--border-light)'}`
        }}
      >
        <div className="cover-content">
          <div className="cover-meta">
            <span className="category-tag">{category}</span>
            <span className="date-tag">
              <Calendar size={12} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'text-bottom' }} />
              Dream Target: {new Date(targetDate).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
            </span>
          </div>

          <h2 className="cover-title gradient-text-rainbow">{name}</h2>
          <p className="cover-dream">🏆 Dream: {dream}</p>
          <p className="cover-why">💡 Why: "{why}"</p>

          <div className="cover-actions">
            <button className="btn-secondary" onClick={onReset} style={{ padding: '8px 16px', fontSize: '13px' }}>
              <Trash2 size={14} style={{ marginRight: '6px', color: 'var(--color-rose)' }} />
              Reset Journey
            </button>
          </div>
        </div>
      </div>

      {/* Stats Board */}
      <div className="dashboard-stats-grid">
        
        <div className="stat-card glass glass-card-glow-indigo">
          <div className="stat-icon" style={{ background: 'rgba(99, 102, 241, 0.1)', color: 'var(--color-indigo)' }}>
            <Award size={22} />
          </div>
          <div className="stat-details">
            <span className="stat-value">{passionScore}%</span>
            <span className="stat-label">Passion Score</span>
          </div>
        </div>

        <div className="stat-card glass glass-card-glow-pink">
          <div className="stat-icon" style={{ background: 'rgba(244, 63, 94, 0.1)', color: 'var(--color-rose)' }}>
            <Flame size={22} />
          </div>
          <div className="stat-details">
            <span className="stat-value">{streak} Days</span>
            <span className="stat-label">Current Streak</span>
          </div>
        </div>

        <div className="stat-card glass glass-card-glow-emerald">
          <div className="stat-icon" style={{ background: 'rgba(16, 185, 129, 0.1)', color: 'var(--color-emerald)' }}>
            <Smile size={22} />
          </div>
          <div className="stat-details">
            <span className="stat-value">
              {checkIns.length > 0 ? getMoodEmoji(checkIns[0].mood) : '—'}
            </span>
            <span className="stat-label">Latest Mood</span>
          </div>
        </div>

        <div className="stat-card glass glass-card-glow-indigo">
          <div className="stat-icon" style={{ background: 'rgba(6, 182, 212, 0.1)', color: 'var(--color-cyan)' }}>
            <Sparkles size={22} />
          </div>
          <div className="stat-details">
            <span className="stat-value">{completedCount} / {totalMilestones}</span>
            <span className="stat-label">Milestones Done</span>
            <div className="progress-bar-container stat-progress-bar">
              <div 
                className="progress-bar-fill" 
                style={{ 
                  width: `${progressPercent}%`, 
                  background: 'linear-gradient(90deg, var(--color-cyan), var(--color-emerald))' 
                }}
              ></div>
            </div>
          </div>
        </div>

      </div>

      {/* GitHub-style Contribution Grid */}
      <div className="activity-grid-card glass">
        <div className="activity-grid-header">
          <h3>Passion Grid</h3>
          <div className="grid-legend">
            <span>Less</span>
            <div className="legend-square" style={{ background: 'rgba(255, 255, 255, 0.03)' }}></div>
            <div className="legend-square" style={{ background: 'rgba(99, 102, 241, 0.2)' }}></div>
            <div className="legend-square" style={{ background: 'rgba(99, 102, 241, 0.4)' }}></div>
            <div className="legend-square" style={{ background: 'rgba(99, 102, 241, 0.7)' }}></div>
            <div className="legend-square" style={{ background: 'rgba(99, 102, 241, 1)' }}></div>
            <span>More</span>
          </div>
        </div>
        
        <div className="activity-grid">
          {activityCells.map((cell) => (
            <div 
              key={cell.id} 
              className={`grid-day level-${cell.level}`}
              data-tooltip={`Day ${cell.id + 1}: ${cell.level > 0 ? `${cell.level} actions logged` : 'No action yet'}`}
            ></div>
          ))}
        </div>
      </div>

      {/* Two-Column Workspace Layout */}
      <div className="dashboard-grid">
        
        {/* Left Column: AI Roadmap checklist */}
        <div className="roadmap-panel glass">
          <div className="dashboard-panel-header">
            <h3>
              <Sparkles size={18} className="accent-indigo" style={{ color: 'var(--color-indigo)' }} />
              AI Generated Roadmap
            </h3>
            <span className="category-tag" style={{ background: 'rgba(99, 102, 241, 0.1)', color: 'var(--color-indigo)' }}>{roadmap.months.length} Months</span>
          </div>

          {roadmap.months.map((monthBlock, mIdx) => (
            <div key={mIdx} className="month-block animate-fade-in">
              <h4 className="month-title">{monthBlock.month}</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {monthBlock.milestones.map((milestone, milIdx) => {
                  const milId = `${mIdx}-${milIdx}`;
                  const isChecked = completedMilestones.includes(milId);
                  
                  return (
                    <div key={milIdx} className={`milestone-item ${isChecked ? 'checked' : ''}`}>
                      <div className="checkbox-wrapper">
                        <button 
                          type="button"
                          className={`custom-checkbox ${isChecked ? 'checked' : ''}`}
                          onClick={() => handleMilestoneToggle(mIdx, milIdx)}
                        >
                          ✓
                        </button>
                      </div>
                      <div className="milestone-details">
                        <h4>{milestone.title}</h4>
                        <p>{milestone.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Right Column: Check-ins, Reflections, Voice Narration */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
          
          {/* Voice Story Widget */}
          <VoiceStoryPlayer 
            passion={passion}
            completedCount={completedCount}
            totalCount={totalMilestones}
            streak={streak}
            recentReflection={currentReflection}
          />

          {/* AI Reflection Panel */}
          <div className="reflection-panel glass">
            <div className="dashboard-panel-header">
              <h3>
                <BrainCircuit size={18} className="accent-cyan" style={{ color: 'var(--color-cyan)' }} />
                AI Weekly Reflection
              </h3>
              {checkIns.length > 0 && (
                <button 
                  className="icon-btn" 
                  onClick={handleGenerateReflection}
                  disabled={isGeneratingReflection}
                  data-tooltip="Regenerate Reflection"
                >
                  <RefreshCw size={14} className={isGeneratingReflection ? 'animate-spin' : ''} />
                </button>
              )}
            </div>

            {currentReflection ? (
              <div className="reflection-content animate-fade-in">
                <p>"{currentReflection}"</p>
              </div>
            ) : (
              <div className="reflection-empty-state">
                <BrainCircuit size={36} style={{ color: 'var(--text-muted)' }} />
                <p>
                  No reflection generated yet. Complete a weekly check-in below, then click to invoke the AI Passion Coach.
                </p>
                <button 
                  className="btn-primary" 
                  onClick={handleGenerateReflection} 
                  disabled={checkIns.length === 0 || isGeneratingReflection}
                  style={{ padding: '8px 16px', fontSize: '13px' }}
                >
                  {isGeneratingReflection ? 'Generating Reflection...' : 'Generate Reflection'}
                </button>
              </div>
            )}
          </div>

          {/* Weekly Check-in Form */}
          <div className="checkin-panel glass">
            <div className="dashboard-panel-header">
              <h3>
                <PenTool size={18} className="accent-pink" style={{ color: 'var(--color-pink)' }} />
                Weekly Check-in
              </h3>
            </div>

            <form onSubmit={handleCheckInSubmit} className="checkin-form">
              <div className="form-group">
                <label>How do you feel about your progress?</label>
                <div className="mood-selector">
                  {[1, 2, 3, 4, 5].map((val) => (
                    <button
                      key={val}
                      type="button"
                      className={`mood-btn ${mood === val ? 'selected' : ''}`}
                      onClick={() => setMood(val)}
                    >
                      {getMoodEmoji(val)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="checkin-accomplish">What did you accomplish this week?</label>
                <input
                  id="checkin-accomplish"
                  type="text"
                  placeholder="e.g. Set up Git, wrote helper function..."
                  value={accomplishments}
                  onChange={(e) => setAccomplishments(e.target.value)}
                  className="glass-input"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="checkin-challenges">What challenges did you face?</label>
                <input
                  id="checkin-challenges"
                  type="text"
                  placeholder="e.g. Git merge conflict, CSS alignment..."
                  value={challenges}
                  onChange={(e) => setChallenges(e.target.value)}
                  className="glass-input"
                  required
                />
              </div>

              <button type="submit" className="btn-primary" style={{ width: '100%' }}>
                Log My Progress
              </button>
            </form>

            {/* Check-in Logs History */}
            {checkIns.length > 0 && (
              <div className="checkin-logs-history">
                <h4>Check-in History</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '180px', overflowY: 'auto' }}>
                  {checkIns.map((log, index) => (
                    <div key={index} className="history-log-item">
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontWeight: 600 }}>{log.accomplishments}</span>
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Challenges: {log.challenges}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span className="history-mood">{getMoodEmoji(log.mood)}</span>
                        <span className="history-date">{log.date}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
  );
}