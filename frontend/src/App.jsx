import React, { useState } from 'react';
import './App.css';

function App() {
  const [text, setText] = useState('');
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(false);
  const [mockInfo, setMockInfo] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // UI / View State
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'study'
  const [studyIndex, setStudyIndex] = useState(0);
  const [studyFlipped, setStudyFlipped] = useState(false);
  
  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterBookmarked, setFilterBookmarked] = useState(false);
  const [filterDifficulty, setFilterDifficulty] = useState('all');

  // Pre-load a sample text for a quick demo
  const loadExample = () => {
    setText(
      "Photosynthesis is a process used by plants and other organisms to convert light energy into chemical energy. " +
      "It occurs primary in the leaves of plants inside organelles called chloroplasts. " +
      "Chloroplasts contain chlorophyll, a green pigment that absorbs light. " +
      "The process requires carbon dioxide, water, and sunlight, and it produces glucose (sugar) and oxygen. " +
      "The chemical equation is 6CO2 + 6H2O + light -> C6H12O6 + 6O2. " +
      "There are two main stages: the light-dependent reactions (which capture solar energy) and the light-independent reactions, " +
      "also known as the Calvin Cycle (which synthesize glucose)."
    );
  };

  const generateCards = async () => {
    if (!text.trim()) return;
    setLoading(true);
    setMockInfo('');
    setErrorMsg('');
    try {
      const response = await fetch('http://localhost:5000/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text })
      });
      
      if (!response.ok) {
        throw new Error(`Server returned error: ${response.statusText}`);
      }

      const data = await response.json();
      
      if (data.flashcards && Array.isArray(data.flashcards)) {
        // Hydrate flashcards with local interaction fields
        const hydrated = data.flashcards.map(card => ({
          ...card,
          id: Math.random().toString(36).substring(2, 9),
          flipped: false,
          bookmarked: false,
          difficulty: null, // 'easy' | 'medium' | 'hard' | null
          history: null // 'correct' | 'incorrect' | null
        }));
        setCards(hydrated);
        
        if (data.info) {
          setMockInfo(data.info);
        }
        setViewMode('grid');
        setStudyIndex(0);
        setStudyFlipped(false);
      } else {
        throw new Error("Invalid response format received from server.");
      }
    } catch (error) {
      console.error("Error generating cards:", error);
      setErrorMsg(error.message || "Failed to generate flashcards. Is the server running?");
    }
    setLoading(false);
  };

  // Grid Card Handlers
  const toggleFlip = (id) => {
    setCards(prev => prev.map(c => c.id === id ? { ...c, flipped: !c.flipped } : c));
  };

  const toggleBookmark = (id, e) => {
    e.stopPropagation(); // Avoid flipping the card
    setCards(prev => prev.map(c => c.id === id ? { ...c, bookmarked: !c.bookmarked } : c));
  };

  const setDifficulty = (id, diff, e) => {
    e.stopPropagation(); // Avoid flipping the card
    setCards(prev => prev.map(c => c.id === id ? { ...c, difficulty: c.difficulty === diff ? null : diff } : c));
  };

  // Study Mode Handlers
  const handleStudyFlip = () => {
    setStudyFlipped(!studyFlipped);
  };

  const handleStudyDifficulty = (id, diff) => {
    setCards(prev => prev.map(c => c.id === id ? { ...c, difficulty: diff } : c));
  };

  const handleStudyAnswer = (id, rating) => {
    setCards(prev => prev.map(c => c.id === id ? { ...c, history: rating } : c));
    handleNextCard();
  };

  const handleNextCard = () => {
    if (studyIndex < filteredCards.length - 1) {
      setStudyIndex(studyIndex + 1);
      setStudyFlipped(false);
    }
  };

  const handlePrevCard = () => {
    if (studyIndex > 0) {
      setStudyIndex(studyIndex - 1);
      setStudyFlipped(false);
    }
  };

  // Card Filtering Logic
  const filteredCards = cards.filter(card => {
    const matchesSearch = 
      card.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      card.answer.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesBookmark = !filterBookmarked || card.bookmarked;
    const matchesDifficulty = filterDifficulty === 'all' || card.difficulty === filterDifficulty;
    return matchesSearch && matchesBookmark && matchesDifficulty;
  });

  // Calculate study mode statistics
  const bookmarkedCount = cards.filter(c => c.bookmarked).length;
  const learnedCount = cards.filter(c => c.history === 'correct').length;
  const easyCount = cards.filter(c => c.difficulty === 'easy').length;
  const mediumCount = cards.filter(c => c.difficulty === 'medium').length;
  const hardCount = cards.filter(c => c.difficulty === 'hard').length;

  return (
    <div className="app-container">
      {mockInfo && (
        <div className="alert-banner mock-banner">
          <div className="banner-content">
            <span className="banner-icon">💡</span>
            <p>{mockInfo}</p>
          </div>
          <button className="banner-close" onClick={() => setMockInfo('')}>&times;</button>
        </div>
      )}

      {errorMsg && (
        <div className="alert-banner error-banner">
          <div className="banner-content">
            <span className="banner-icon">⚠️</span>
            <p>{errorMsg}</p>
          </div>
          <button className="banner-close" onClick={() => setErrorMsg('')}>&times;</button>
        </div>
      )}

      <header className="hero-header">
        <div className="logo-section">
          <span className="logo-spark">⚡</span>
          <h1>StudySpark</h1>
        </div>
        <p className="subtitle">AI-Powered Flashcard Generator</p>
      </header>
      
      <main className="main-content">
        <section className="input-section">
          <div className="textarea-container">
            <textarea 
              placeholder="Paste your lecture notes, textbook chapters, or articles here..." 
              value={text} 
              onChange={(e) => setText(e.target.value)}
              maxLength={4000}
            />
            <div className="textarea-footer">
              <button className="btn-secondary" onClick={loadExample} disabled={loading}>
                ✨ Try Photosynthesis Example
              </button>
              <span className="char-count">{text.length}/4000</span>
            </div>
          </div>
          
          <button 
            className={`btn-primary ${loading ? 'loading' : ''}`} 
            onClick={generateCards} 
            disabled={loading || !text.trim()}
          >
            {loading ? (
              <span className="loader-container">
                <span className="spinner"></span> Generating Flashcards...
              </span>
            ) : (
              'Generate Flashcards ⚡'
            )}
          </button>
        </section>

        {cards.length > 0 && (
          <section className="dashboard-section">
            <div className="controls-row">
              <div className="view-selector">
                <button 
                  className={`tab-btn ${viewMode === 'grid' ? 'active' : ''}`}
                  onClick={() => setViewMode('grid')}
                >
                  Grid View ({filteredCards.length})
                </button>
                <button 
                  className={`tab-btn ${viewMode === 'study' ? 'active' : ''}`}
                  onClick={() => {
                    setViewMode('study');
                    setStudyFlipped(false);
                    setStudyIndex(0);
                  }}
                >
                  Study Mode
                </button>
              </div>

              {viewMode === 'grid' && (
                <div className="filter-controls">
                  <input 
                    type="text" 
                    placeholder="Search cards..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="search-input"
                  />
                  
                  <button 
                    className={`filter-btn ${filterBookmarked ? 'active' : ''}`}
                    onClick={() => setFilterBookmarked(!filterBookmarked)}
                  >
                    ⭐ Starred
                  </button>

                  <select 
                    value={filterDifficulty} 
                    onChange={(e) => setFilterDifficulty(e.target.value)}
                    className="difficulty-select"
                  >
                    <option value="all">All Levels</option>
                    <option value="easy">🟢 Easy</option>
                    <option value="medium">🟡 Medium</option>
                    <option value="hard">🔴 Hard</option>
                  </select>
                </div>
              )}
            </div>

            {/* QUICK STATS */}
            <div className="stats-strip">
              <span>⭐ Starred: <strong>{bookmarkedCount}</strong></span>
              <span>🟢 Easy: <strong>{easyCount}</strong></span>
              <span>🟡 Medium: <strong>{mediumCount}</strong></span>
              <span>🔴 Hard: <strong>{hardCount}</strong></span>
              <span>✅ Self-Tested: <strong>{learnedCount}/{cards.length}</strong></span>
            </div>

            {/* GRID VIEW */}
            {viewMode === 'grid' && (
              <div className="flashcards-grid">
                {filteredCards.length === 0 ? (
                  <div className="empty-results">
                    <p>No cards match your filter criteria.</p>
                  </div>
                ) : (
                  filteredCards.map((card, idx) => (
                    <div 
                      className={`card-container ${card.flipped ? 'flipped' : ''}`} 
                      key={card.id}
                      onClick={() => toggleFlip(card.id)}
                    >
                      <div className="card-inner">
                        {/* Front Side */}
                        <div className="card-face card-front">
                          <div className="card-header">
                            <span className="card-number">#{idx + 1}</span>
                            <button 
                              className={`star-btn ${card.bookmarked ? 'starred' : ''}`} 
                              onClick={(e) => toggleBookmark(card.id, e)}
                              title="Star for review"
                            >
                              ★
                            </button>
                          </div>
                          
                          <div className="card-body">
                            <span className="card-label">QUESTION</span>
                            <p className="card-text">{card.question}</p>
                          </div>

                          <div className="card-footer" onClick={(e) => e.stopPropagation()}>
                            <span className="diff-title">Mark level:</span>
                            <div className="diff-pills">
                              <button 
                                className={`pill pill-easy ${card.difficulty === 'easy' ? 'active' : ''}`}
                                onClick={(e) => setDifficulty(card.id, 'easy', e)}
                              >
                                Easy
                              </button>
                              <button 
                                className={`pill pill-med ${card.difficulty === 'medium' ? 'active' : ''}`}
                                onClick={(e) => setDifficulty(card.id, 'medium', e)}
                              >
                                Med
                              </button>
                              <button 
                                className={`pill pill-hard ${card.difficulty === 'hard' ? 'active' : ''}`}
                                onClick={(e) => setDifficulty(card.id, 'hard', e)}
                              >
                                Hard
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Back Side */}
                        <div className="card-face card-back">
                          <div className="card-header">
                            <span className="card-number">#{idx + 1}</span>
                            <button 
                              className={`star-btn ${card.bookmarked ? 'starred' : ''}`} 
                              onClick={(e) => toggleBookmark(card.id, e)}
                            >
                              ★
                            </button>
                          </div>

                          <div className="card-body">
                            <span className="card-label">ANSWER</span>
                            <p className="card-text">{card.answer}</p>
                          </div>

                          <div className="card-footer hint-text">
                            Click card to flip back
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* STUDY MODE */}
            {viewMode === 'study' && (
              <div className="study-container">
                {filteredCards.length === 0 ? (
                  <div className="empty-results">
                    <p>No cards match your filter criteria to study. Check your filters.</p>
                  </div>
                ) : (
                  <div className="study-session-box">
                    <div className="study-progress">
                      <div className="progress-text">
                        Card <strong>{studyIndex + 1}</strong> of <strong>{filteredCards.length}</strong>
                      </div>
                      <div className="progress-bar-bg">
                        <div 
                          className="progress-bar-fill" 
                          style={{ width: `${((studyIndex + 1) / filteredCards.length) * 100}%` }}
                        ></div>
                      </div>
                    </div>

                    {/* Main Single Card */}
                    <div 
                      className={`card-container study-card ${studyFlipped ? 'flipped' : ''}`}
                      onClick={handleStudyFlip}
                    >
                      <div className="card-inner">
                        {/* Front Side */}
                        <div className="card-face card-front">
                          <div className="card-header">
                            <span className="card-number">Study Card #{studyIndex + 1}</span>
                            {filteredCards[studyIndex].difficulty && (
                              <span className={`status-badge badge-${filteredCards[studyIndex].difficulty}`}>
                                {filteredCards[studyIndex].difficulty.toUpperCase()}
                              </span>
                            )}
                          </div>
                          <div className="card-body study-body">
                            <span className="card-label">QUESTION</span>
                            <p className="card-text font-large">{filteredCards[studyIndex].question}</p>
                          </div>
                          <div className="card-footer hint-text">
                            Click card to reveal answer
                          </div>
                        </div>

                        {/* Back Side */}
                        <div className="card-face card-back">
                          <div className="card-header">
                            <span className="card-number">Study Card #{studyIndex + 1}</span>
                            {filteredCards[studyIndex].bookmarked && <span className="starred-indicator">⭐ Starred</span>}
                          </div>
                          <div className="card-body study-body">
                            <span className="card-label">ANSWER</span>
                            <p className="card-text font-large">{filteredCards[studyIndex].answer}</p>
                          </div>
                          <div className="card-footer hint-text">
                            Click card to view question
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Study Interactions */}
                    <div className="study-actions">
                      <div className="self-evaluation">
                        <p>How well did you know this?</p>
                        <div className="evaluation-buttons">
                          <button 
                            className={`eval-btn incorrect ${filteredCards[studyIndex].history === 'incorrect' ? 'selected' : ''}`}
                            onClick={() => handleStudyAnswer(filteredCards[studyIndex].id, 'incorrect')}
                          >
                            ❌ Got it Wrong
                          </button>
                          <button 
                            className={`eval-btn correct ${filteredCards[studyIndex].history === 'correct' ? 'selected' : ''}`}
                            onClick={() => handleStudyAnswer(filteredCards[studyIndex].id, 'correct')}
                          >
                            ✅ Knew It!
                          </button>
                        </div>
                      </div>

                      <div className="navigation-controls">
                        <button 
                          onClick={handlePrevCard} 
                          disabled={studyIndex === 0}
                          className="nav-btn"
                        >
                          ◀ Previous
                        </button>
                        
                        <div className="card-quick-actions">
                          <button 
                            className={`study-star-btn ${filteredCards[studyIndex].bookmarked ? 'starred' : ''}`}
                            onClick={(e) => toggleBookmark(filteredCards[studyIndex].id, e)}
                          >
                            {filteredCards[studyIndex].bookmarked ? '★ Starred' : '☆ Star'}
                          </button>
                          
                          <select 
                            value={filteredCards[studyIndex].difficulty || ''} 
                            onChange={(e) => handleStudyDifficulty(filteredCards[studyIndex].id, e.target.value || null)}
                            className="study-diff-select"
                          >
                            <option value="">Set Difficulty</option>
                            <option value="easy">🟢 Easy</option>
                            <option value="medium">🟡 Medium</option>
                            <option value="hard">🔴 Hard</option>
                          </select>
                        </div>

                        <button 
                          onClick={handleNextCard} 
                          disabled={studyIndex === filteredCards.length - 1}
                          className="nav-btn"
                        >
                          Next ▶
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* LOADING STATE SKELETON */}
        {loading && (
          <section className="loading-grid-section">
            <h3 className="loading-heading">AI is reading notes and crafting flashcards...</h3>
            <div className="flashcards-grid">
              {[1, 2, 3, 4].map(n => (
                <div className="skeleton-card" key={n}>
                  <div className="skeleton-header">
                    <div className="skeleton-line short"></div>
                    <div className="skeleton-circle"></div>
                  </div>
                  <div className="skeleton-body">
                    <div className="skeleton-line full"></div>
                    <div className="skeleton-line medium"></div>
                    <div className="skeleton-line full"></div>
                  </div>
                  <div className="skeleton-footer">
                    <div className="skeleton-line short"></div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {cards.length === 0 && !loading && (
          <section className="empty-intro-section">
            <div className="intro-card">
              <h3>Get Started</h3>
              <p>Type or paste your notes above and click <strong>Generate Flashcards</strong>. StudySpark will use Gemini AI to scan the text and output a tailored deck of interactive cards.</p>
              <div className="feature-badges">
                <div className="f-badge">⚡ Instant AI Generation</div>
                <div className="f-badge">🔄 3D Flippable Cards</div>
                <div className="f-badge">🎯 Study Recall Mode</div>
                <div className="f-badge">⭐ Star for Review</div>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;
