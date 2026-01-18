"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import "./results.css";
import "../fonts.css";
import { ChevronDown, ChevronUp, Check, ExternalLink } from "lucide-react";
import { CardImage } from "@/components/CardImage";
import cardsData from "@/data/cards.json";
import { scoreAllCards } from "@/lib/scorer";
import { calculateRewards } from "@/lib/rewards-calculator";
import { CATEGORIES } from "@/lib/types";
import type {
  CardScoreBreakdown,
  CreditCard,
  QuestionnaireAnswers,
  Category,
  SpendingByCategory,
} from "@/lib/types";

// ============================================================================
// TYPES
// ============================================================================

/** Extended breakdown including category rewards */
interface ExtendedCardBreakdown extends CardScoreBreakdown {
  categoryRewards: Record<Category, number>;
}

/** Parse response from the PDF API */
interface ParseResponse {
  transactions: { date: string; merchant: string; amount: number }[];
  categorized: Record<string, Category>;
  unknowns: { date: string; merchant: string; amount: number }[];
  spending: Record<Category, number>;
  statementPeriod: {
    startDate: string;
    endDate: string;
    daysInPeriod: number;
  } | null;
  isNormalized: boolean;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const DEFAULT_ANSWERS: QuestionnaireAnswers = {
  goal: "rewards",
  feeTolerance: "worthIt",
  rewardType: "flexible",
  groceryStore: "mixed",
  mustHavePerks: [],
  loyaltyPrograms: [],
};

const DEFAULT_SPENDING: SpendingByCategory = {
  groceries: 400,
  dining: 200,
  gas: 150,
  travel: 100,
  transit: 50,
  streaming: 30,
  drugstore: 50,
  recurring: 150,
  other: 200,
};

const CATEGORY_LABELS: Record<Category, string> = {
  groceries: "Groceries",
  dining: "Dining",
  gas: "Gas",
  travel: "Travel",
  transit: "Transit",
  streaming: "Streaming",
  drugstore: "Drugstore",
  recurring: "Recurring",
  other: "Other",
};

const formatCurrency = (value: number) =>
  value.toLocaleString("en-CA", { style: "currency", currency: "CAD" });

// ============================================================================
// RESULTS PAGE COMPONENT
// ============================================================================

export default function ResultsPage() {
  const router = useRouter();
  const [answers, setAnswers] = useState<QuestionnaireAnswers | null>(null);
  const [baseSpending, setBaseSpending] = useState<SpendingByCategory | null>(null);
  const [spending, setSpending] = useState<SpendingByCategory>(DEFAULT_SPENDING);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedCard, setExpandedCard] = useState<string | null>(null);
  const [compareCards, setCompareCards] = useState<Set<string>>(new Set());
  const [showComparison, setShowComparison] = useState(false);


  // Load data from sessionStorage on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        // Load survey answers
        const savedAnswers = sessionStorage.getItem("surveyAnswers");
        console.log(savedAnswers)
        
        if (savedAnswers) {
          setAnswers(JSON.parse(savedAnswers));
        } else {
          setAnswers(DEFAULT_ANSWERS);
        }

        // Load uploaded files and parse them
        const savedFiles = sessionStorage.getItem("uploadedFiles");
        if (savedFiles) {
          const fileData = JSON.parse(savedFiles);
          // Parse files through API
          const allSpending: SpendingByCategory = { ...DEFAULT_SPENDING };
          let totalMonths = 0;

          for (const fileInfo of fileData) {
            // Files are stored as base64
            const response = await fetch("/api/parse-pdf", {
              method: "POST",
              body: createFormDataFromBase64(fileInfo.data, fileInfo.name),
            });

            if (response.ok) {
              const data: ParseResponse = await response.json();
              // Accumulate spending
              for (const [cat, amount] of Object.entries(data.spending)) {
                allSpending[cat as Category] += amount;
              }
              totalMonths++;
            }
          }

          // Average if multiple months
          if (totalMonths > 0) {
            for (const cat of CATEGORIES) {
              allSpending[cat] = Math.round((allSpending[cat] / totalMonths) * 100) / 100;
            }
            setBaseSpending(allSpending);
            setSpending(allSpending);
          }
        } else {
          // No files uploaded, use defaults
          setBaseSpending(DEFAULT_SPENDING);
          setSpending(DEFAULT_SPENDING);
        }

        setLoading(false);
        console.log(answers)
      } catch (err) {
        console.error("Error loading data:", err);
        setError("Failed to load your data. Please try again.");
        setLoading(false);
      }
    };

    loadData();
  }, []);

  // Score cards when spending or answers change
  const scores = useMemo((): ExtendedCardBreakdown[] => {
    if (!answers) return [];

    const cards = cardsData as CreditCard[];
    const computedScores = scoreAllCards(cards, spending, answers);

    // Extend with category-by-category rewards breakdown
    return computedScores.map((score) => {
      const rewardsResult = calculateRewards(score.card, spending);
      return {
        ...score,
        categoryRewards: rewardsResult.categoryBreakdown,
      };
    });
  }, [spending, answers]);

  // Handle spending slider change
  const handleSpendingChange = (category: Category, value: number) => {
    setSpending((prev) => ({
      ...prev,
      [category]: value,
    }));
  };

  // Reset spending to original values
  const handleResetSpending = () => {
    if (baseSpending) {
      setSpending(baseSpending);
    }
  };

  // Toggle card for comparison
  const toggleCompare = (cardId: string) => {
    setCompareCards((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(cardId)) {
        newSet.delete(cardId);
      } else if (newSet.size < 3) {
        newSet.add(cardId);
      }
      return newSet;
    });
  };

  // Get cards selected for comparison
  const comparisonCards = useMemo(() => {
    return scores.filter((s) => compareCards.has(s.card.id));
  }, [scores, compareCards]);

  if (loading) {
    return (
      <div className="results-page">
        <div className="results-loading">
          <div className="results-loading-spinner"></div>
          <p className="dm-mono-medium">Analyzing your spending patterns...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="results-page">
        <div className="results-error">
          <p className="dm-mono-medium">{error}</p>
          <button
            className="results-button dm-mono-heavy"
            onClick={() => router.push("/")}
          >
            Start Over
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="results-page">
      <style>
        {`@import url('https://fonts.googleapis.com/css2?family=DM+Mono:ital,wght@0,300;0,400;0,500;1,300;1,400;1,500&family=Funnel+Display:wght@300..800&family=Funnel+Sans:ital,wght@0,300..800;1,300..800&family=Outfit:wght@100..900&display=swap');`}
      </style>

      {/* Header */}
      <div className="results-header-bubble">
        <h1 className="results-title funnel-display-400">
          card<span className="results-title-match funnel-display-700">match</span>.ca
        </h1>
        <h3 className="results-tagline dm-mono-medium">Your personalized recommendations</h3>
      </div>

      {/* Main content layout */}
      <div className="results-content">
        {/* Spending Sliders Panel */}
        <div className="results-sliders-panel">
          <div className="results-sliders-header">
            <h2 className="dm-mono-heavy">Monthly Spending</h2>
            <button
              className="results-reset-button dm-mono-medium"
              onClick={handleResetSpending}
            >
              Reset
            </button>
          </div>
          <p className="results-sliders-subtitle dm-mono-light">
            Calculated from your statements. Adjust sliders to explore scenarios - Reset restores original values.
          </p>

          <div className="results-sliders-list">
            {CATEGORIES.map((category) => (
              <div key={category} className="results-slider-item">
                <div className="results-slider-label">
                  <span className="dm-mono-medium">{CATEGORY_LABELS[category]}</span>
                  <span className="dm-mono-heavy">{formatCurrency(spending[category])}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="2000"
                  step="10"
                  value={spending[category]}
                  onChange={(e) =>
                    handleSpendingChange(category, parseInt(e.target.value))
                  }
                  className="results-slider"
                />
              </div>
            ))}
          </div>

          <div className="results-spending-total">
            <span className="dm-mono-medium">Average Monthly Spend</span>
            <span className="dm-mono-heavy">
              {formatCurrency(Object.values(spending).reduce((a, b) => a + b, 0))}
            </span>
          </div>
        </div>

        {/* Cards List Panel */}
        <div className="results-cards-panel">
          {/* Title and Compare Button Row */}
          <div className="results-cards-header-row">
            <h2 className="results-cards-title dm-mono-heavy">
              Your best matches
            </h2>
            {compareCards.size >= 2 && (
              <button
                className={`results-compare-button dm-mono-heavy ${showComparison ? "active" : ""}`}
                onClick={() => setShowComparison(!showComparison)}
              >
                {showComparison ? "Hide Comparison" : `Compare ${compareCards.size} Cards`}
              </button>
            )}
          </div>

          {/* Comparison View */}
          {showComparison && comparisonCards.length >= 2 && (
            <div className="results-comparison-view">
              <h2 className="dm-mono-heavy">Side-by-Side Comparison</h2>
              <div className="results-comparison-table">
                <div className="results-comparison-header">
                  <div className="results-comparison-label"></div>
                  {comparisonCards.map((card) => (
                    <div key={card.card.id} className="results-comparison-card-header">
                      <span className="dm-mono-heavy">{card.card.name}</span>
                      <span className="dm-mono-light">{card.card.issuer}</span>
                    </div>
                  ))}
                </div>

                {/* Match Score Row */}
                <div className="results-comparison-row highlight">
                  <div className="results-comparison-label dm-mono-medium">Match Score</div>
                  {comparisonCards.map((card) => (
                    <div key={card.card.id} className="results-comparison-cell dm-mono-heavy">
                      {card.matchScore}%
                    </div>
                  ))}
                </div>

                {/* Net Value Row */}
                <div className="results-comparison-row highlight">
                  <div className="results-comparison-label dm-mono-medium">Net Value/yr</div>
                  {comparisonCards.map((card) => (
                    <div key={card.card.id} className="results-comparison-cell dm-mono-heavy">
                      {formatCurrency(card.netValue)}
                    </div>
                  ))}
                </div>

                {/* Annual Fee Row */}
                <div className="results-comparison-row">
                  <div className="results-comparison-label dm-mono-medium">Annual Fee</div>
                  {comparisonCards.map((card) => (
                    <div key={card.card.id} className="results-comparison-cell dm-mono-medium">
                      {card.card.annualFee === 0 ? "Free" : formatCurrency(card.card.annualFee)}
                    </div>
                  ))}
                </div>

                {/* Network Row */}
                <div className="results-comparison-row">
                  <div className="results-comparison-label dm-mono-medium">Network</div>
                  {comparisonCards.map((card) => (
                    <div key={card.card.id} className="results-comparison-cell dm-mono-medium">
                      {card.card.network.toUpperCase()}
                    </div>
                  ))}
                </div>

                {/* Category Multipliers */}
                {CATEGORIES.map((cat) => (
                  <div key={cat} className="results-comparison-row">
                    <div className="results-comparison-label dm-mono-medium">
                      {CATEGORY_LABELS[cat]}
                    </div>
                    {comparisonCards.map((card) => {
                      const multiplier = card.card.multipliers[cat];
                      const isBest = Math.max(...comparisonCards.map((c) => c.card.multipliers[cat])) === multiplier && multiplier > 1;
                      return (
                        <div
                          key={card.card.id}
                          className={`results-comparison-cell dm-mono-medium ${isBest ? "best" : ""}`}
                        >
                          {multiplier}x
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Ranked Cards List */}
          <div className="results-cards-list">
            {scores.map((result, index) => (
              <div key={result.card.id} className="results-card-item">
                {/* Card Header - Always Visible */}
                <div
                  className="results-card-header"
                  onClick={() =>
                    setExpandedCard(expandedCard === result.card.id ? null : result.card.id)
                  }
                >
                  {/* Top Row: Rank + Name + Actions */}
                  <div className="results-card-top-row">
                    <div className="results-card-rank">
                      <span className={`results-rank-number ${index < 3 ? "top-three" : ""} funnel-display-600`}>
                        #{index + 1}
                      </span>
                    </div>

                    <div className="results-card-name-row">
                      <span className="results-card-name dm-mono-heavy">{result.card.name}</span>
                      {result.networkWarning && (
                        <span className="results-network-warning dm-mono-light">
                          Limited acceptance
                        </span>
                      )}
                    </div>

                    <div className="results-card-actions">
                      <button
                        className={`results-compare-checkbox ${compareCards.has(result.card.id) ? "checked" : ""}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleCompare(result.card.id);
                        }}
                        title="Add to comparison"
                      >
                        {compareCards.has(result.card.id) && <Check size={16} />}
                      </button>
                      {expandedCard === result.card.id ? (
                        <ChevronUp className="results-expand-icon" />
                      ) : (
                        <ChevronDown className="results-expand-icon" />
                      )}
                    </div>
                  </div>

                  {/* Bottom Row: Image + Details + Scores */}
                  <div className="results-card-bottom-row">
                    <CardImage
                      cardId={result.card.id}
                      cardName={result.card.name}
                      network={result.card.network}
                      size="thumbnail"
                    />

                    <div className="results-card-info">
                      <span className="results-card-issuer dm-mono-light">{result.card.issuer}</span>
                      <span className="results-card-network dm-mono-light">{result.card.network.toUpperCase()}</span>
                      <span className="results-card-fee dm-mono-light">
                        {result.card.annualFee === 0 ? "No annual fee" : `${formatCurrency(result.card.annualFee)}/yr`}
                      </span>
                    </div>

                    <div className="results-card-scores">
                      <div className="results-net-value">
                        <span className="results-value-label dm-mono-light">Net Value</span>
                        <span className={`results-value-amount dm-mono-heavy ${result.netValue >= 0 ? "positive" : "negative"}`}>
                          {formatCurrency(result.netValue)}/yr
                        </span>
                      </div>
                      <div className="results-match-score">
                        <span className="results-match-label dm-mono-light">Match</span>
                        <span className="results-match-value funnel-display-700">{result.matchScore}%</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Expanded Details */}
                {expandedCard === result.card.id && (
                  <div className="results-card-details">
                    <div className="results-card-image-large">
                      <CardImage
                        cardId={result.card.id}
                        cardName={result.card.name}
                        network={result.card.network}
                        size="large"
                      />
                    </div>
                    <div className="results-details-grid">
                      {/* Score Breakdown */}
                      <div className="results-detail-section">
                        <h4 className="dm-mono-heavy">Score Breakdown</h4>
                        <div className="results-score-bars">
                          <div className="results-score-bar-item">
                            <span className="dm-mono-medium">Rewards (50%)</span>
                            <div className="results-score-bar">
                              <div
                                className="results-score-bar-fill rewards"
                                style={{ width: `${result.rewardsScore}%` }}
                              />
                            </div>
                            <span className="dm-mono-heavy">{result.rewardsScore}</span>
                          </div>
                          <div className="results-score-bar-item">
                            <span className="dm-mono-medium">Preferences (30%)</span>
                            <div className="results-score-bar">
                              <div
                                className="results-score-bar-fill preferences"
                                style={{ width: `${result.preferenceScore}%` }}
                              />
                            </div>
                            <span className="dm-mono-heavy">{result.preferenceScore}</span>
                          </div>
                          <div className="results-score-bar-item">
                            <span className="dm-mono-medium">Goal Fit (20%)</span>
                            <div className="results-score-bar">
                              <div
                                className="results-score-bar-fill goal"
                                style={{ width: `${result.goalScore}%` }}
                              />
                            </div>
                            <span className="dm-mono-heavy">{result.goalScore}</span>
                          </div>
                        </div>
                        <p className="results-raw-rewards dm-mono-light">
                          Gross rewards: {formatCurrency(result.rawRewards)}/yr
                        </p>
                      </div>

                      {/* Category Rewards */}
                      <div className="results-detail-section">
                        <h4 className="dm-mono-heavy">Rewards by Category</h4>
                        <div className="results-category-rewards">
                          {CATEGORIES.map((cat) => (
                            <div
                              key={cat}
                              className={`results-category-item ${result.card.multipliers[cat] > 1 ? "bonus" : ""}`}
                            >
                              <span className="dm-mono-medium">{CATEGORY_LABELS[cat]}</span>
                              <span className="dm-mono-medium">{result.card.multipliers[cat]}x</span>
                              <span className="dm-mono-heavy">
                                {formatCurrency(result.categoryRewards[cat] * 12)}/yr
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Card Perks */}
                      <div className="results-detail-section">
                        <h4 className="dm-mono-heavy">Card Perks</h4>
                        <ul className="results-perks-list">
                          {Object.entries(result.card.perks)
                            .filter(([, has]) => has)
                            .map(([perk]) => (
                              <li key={perk} className="dm-mono-medium">
                                {formatPerkName(perk)}
                                {answers?.mustHavePerks.includes(perk as typeof answers.mustHavePerks[number]) && (
                                  <span className="results-perk-wanted"> (wanted)</span>
                                )}
                              </li>
                            ))}
                        </ul>
                        {result.card.loyaltyProgram && (
                          <p className="results-loyalty dm-mono-medium">
                            Earns: <strong>{result.card.loyaltyProgram}</strong>
                            {answers?.loyaltyPrograms.includes(result.card.loyaltyProgram) && (
                              <span className="results-loyalty-match"> (you collect this!)</span>
                            )}
                          </p>
                        )}
                        {result.card.notes && (
                          <p className="results-notes dm-mono-light">{result.card.notes}</p>
                        )}
                      </div>
                    </div>

                    {/* Apply Button */}
                    <a
                      href={result.card.applyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="results-apply-button dm-mono-heavy"
                    >
                      Apply Now <ExternalLink size={18} />
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Back Button */}
      <div className="results-footer">
        <button
          className="results-back-button dm-mono-heavy"
          onClick={() => router.push("/survey")}
        >
          Retake Survey
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function formatPerkName(perk: string): string {
  const names: Record<string, string> = {
    loungeAccess: "Airport Lounge Access",
    travelInsurance: "Travel Insurance",
    tripCancellation: "Trip Cancellation",
    purchaseProtection: "Purchase Protection",
    extendedWarranty: "Extended Warranty",
    roadside: "Roadside Assistance",
    noForeignFees: "No Foreign Transaction Fees",
    priceProtection: "Price Protection",
    mobileInsurance: "Mobile Device Insurance",
  };
  return names[perk] || perk;
}

function createFormDataFromBase64(base64: string, filename: string): FormData {
  const byteCharacters = atob(base64);
  const byteNumbers = new Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  const byteArray = new Uint8Array(byteNumbers);
  const blob = new Blob([byteArray], { type: "application/pdf" });
  const file = new File([blob], filename, { type: "application/pdf" });

  const formData = new FormData();
  formData.set("file", file);
  return formData;
}
