import { ORGAN_CATALOG_MAP, formatAnalysisForDisplay } from '../utilities/organModel.js';

const MOCK_LATENCY_MS = 320;

const GENERAL_RECOMMENDATIONS = [
  'Maintain a consistent sleep schedule with 7 to 9 hours of rest.',
  'Drink water regularly throughout the day to stay hydrated.',
  'Include at least 30 minutes of moderate physical activity most days.',
  'Choose balanced meals with whole foods, fruits, and vegetables.',
  'Take short breaks from screens and practice daily stress-relief habits.',
];

const DEFAULT_ORGAN_NOTES = {
  brain: 'Balanced rest, hydration, and moderate screen habits support focus and daily mental clarity.',
  heart: 'Regular movement, restful sleep, and balanced nutrition support everyday cardiovascular wellness.',
  lungs: 'Smoke-free air and regular physical activity support comfortable breathing.',
  liver: 'Balanced meals and limiting alcohol help the body process nutrients smoothly.',
  kidneys: 'Consistent water intake throughout the day supports normal fluid balance.',
  stomach: 'Whole foods, manageable stress, and mindful habits support comfortable digestion.',
};

function classifyStatus(score) {
  if (score >= 60) return { status: 'critical', color: '#EF4444', animation: 'intense_pulse' };
  if (score >= 30) return { status: 'warning', color: '#F59E0B', animation: 'pulse' };
  return { status: 'normal', color: '#22C55E', animation: 'idle' };
}

/**
 * Explicitly labeled Demo Mode service used ONLY when the FastAPI backend
 * is unavailable. Mirrors backend/services/health_engine.py so the schema matches
 * identically without disguising demo results as real AI responses.
 */
export async function runMockLifestyleAnalysis(
  habits,
  { derivedDietTier = 'low', signal, immediate = false } = {}
) {
  if (!immediate) {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(resolve, MOCK_LATENCY_MS);
      if (signal) {
        if (signal.aborted) {
          clearTimeout(timer);
          reject(new DOMException('Aborted', 'AbortError'));
          return;
        }
        signal.addEventListener(
          'abort',
          () => {
            clearTimeout(timer);
            reject(new DOMException('Aborted', 'AbortError'));
          },
          { once: true }
        );
      }
    });
  }

  const organIds = Object.keys(ORGAN_CATALOG_MAP);
  const scores = Object.fromEntries(organIds.map((id) => [id, 0]));
  const reasons = Object.fromEntries(organIds.map((id) => [id, []]));
  const recommendations = [];

  const pushRule = (reason, recommendation, impacts) => {
    Object.entries(impacts).forEach(([organId, pts]) => {
      scores[organId] = Math.min(100, scores[organId] + pts);
      if (!reasons[organId].includes(reason)) {
        reasons[organId].push(reason);
      }
    });
    if (recommendation && !recommendations.includes(recommendation)) {
      recommendations.push(recommendation);
    }
  };

  if (habits.sleep_hours < 6.0) {
    pushRule('Insufficient sleep', 'Aim for 7 to 9 hours of consistent sleep each night.', {
      brain: 30,
      heart: 20,
    });
  } else if (habits.sleep_hours < 7.0) {
    pushRule(
      'Slightly short sleep duration',
      'Aim for 7 to 9 hours of consistent sleep each night.',
      { brain: 15, heart: 10 }
    );
  }

  if (habits.water_intake_liters < 1.5) {
    pushRule(
      'Low water intake',
      'Keep a water bottle nearby and drink water regularly throughout the day.',
      { kidneys: 35, brain: 15 }
    );
  } else if (habits.water_intake_liters < 2.0) {
    pushRule(
      'Below-target daily water intake',
      'Keep a water bottle nearby and drink water regularly throughout the day.',
      { kidneys: 15, brain: 10 }
    );
  }

  if (habits.exercise_minutes < 20) {
    pushRule(
      'Low physical activity',
      'Include at least 30 minutes of moderate physical activity most days.',
      { heart: 30 }
    );
  } else if (habits.exercise_minutes < 30) {
    pushRule(
      'Below-target daily physical activity',
      'Include at least 30 minutes of moderate physical activity most days.',
      { heart: 15 }
    );
  }

  const dietTier = derivedDietTier || habits.junk_food_frequency || 'low';
  if (dietTier === 'high') {
    pushRule(
      'Elevated sugar/sodium nutritional load',
      'Balance daily meals with fibre-rich whole foods and lower added sugar or sodium.',
      { heart: 25, stomach: 35, liver: 30 }
    );
  } else if (dietTier === 'moderate') {
    pushRule(
      'Moderate sugar/sodium nutritional load',
      'Balance daily meals with fibre-rich whole foods and lower added sugar or sodium.',
      { heart: 10, stomach: 15, liver: 10 }
    );
  }

  if (habits.stress_level === 'high') {
    pushRule(
      'High stress',
      'Practice daily stress-relief habits such as deep breathing or short walks.',
      { brain: 30, heart: 25, stomach: 25 }
    );
  } else if (habits.stress_level === 'moderate') {
    pushRule(
      'Moderate stress level',
      'Practice daily stress-relief habits such as deep breathing or short walks.',
      { brain: 15, heart: 10, stomach: 10 }
    );
  }

  if (habits.screen_time_hours > 8.0) {
    pushRule(
      'Excessive screen time',
      'Take regular screen breaks and limit bright screens before bedtime.',
      { brain: 25 }
    );
  } else if (habits.screen_time_hours > 6.0) {
    pushRule(
      'Elevated daily screen time',
      'Take regular screen breaks and limit bright screens before bedtime.',
      { brain: 10 }
    );
  }

  if (habits.smoking) {
    pushRule('Smoking', 'Seek supportive resources to reduce or quit smoking.', {
      lungs: 65,
      heart: 35,
    });
  }

  if (habits.alcohol_consumption === 'frequent') {
    pushRule(
      'Frequent alcohol consumption',
      'Limit alcohol intake and include alcohol-free days each week.',
      { liver: 45, brain: 25, stomach: 30 }
    );
  } else if (habits.alcohol_consumption === 'occasional') {
    pushRule(
      'Occasional alcohol consumption',
      'Keep alcohol consumption moderate and stay hydrated.',
      { liver: 15, stomach: 10 }
    );
  }

  const avgImpact =
    Object.values(scores).reduce((sum, val) => sum + val, 0) / organIds.length;
  const overallScore = Math.max(0, Math.min(100, 100 - Math.round(avgImpact)));

  const organs = {};
  for (const organId of organIds) {
    const score = scores[organId];
    const vis = classifyStatus(score);
    const organReasons = reasons[organId];
    const joined = organReasons.map((r) => r.toLowerCase()).join(', ');
    const explanation =
      organReasons.length === 0
        ? `No ${organId}-related lifestyle rules were triggered. ${DEFAULT_ORGAN_NOTES[organId]}`
        : vis.status === 'critical'
          ? `Multiple or high-intensity habits (${joined}) triggered this demo state. ${DEFAULT_ORGAN_NOTES[organId]}`
          : `Triggered habits (${joined}) may influence how you feel day to day. ${DEFAULT_ORGAN_NOTES[organId]}`;

    organs[organId] = {
      status: vis.status,
      impact_score: score,
      color: vis.color,
      animation: vis.animation,
      reasons: organReasons,
      explanation,
    };
  }

  for (const tip of GENERAL_RECOMMENDATIONS) {
    if (recommendations.length >= 5) break;
    if (!recommendations.includes(tip)) recommendations.push(tip);
    if (recommendations.length >= 3) break;
  }
  while (recommendations.length < 3) {
    const nextTip = GENERAL_RECOMMENDATIONS[recommendations.length];
    if (!recommendations.includes(nextTip)) recommendations.push(nextTip);
  }

  const summary =
    overallScore >= 85
      ? 'Demo mode: your self-reported habits look well balanced overall, with few or no lifestyle rules triggered.'
      : overallScore >= 60
        ? 'Demo mode: your lifestyle shows a mix of supportive habits and a few areas where small adjustments could help.'
        : 'Demo mode: several everyday habits triggered educational visualization alerts, highlighting opportunities to build steadier routines.';

  const motivationalMessage =
    overallScore >= 85
      ? 'Keep up your steady daily routines—consistency supports everyday wellbeing.'
      : 'Every positive change counts—start with one manageable habit today.';

  const rawDemoPayload = {
    success: true,
    overall_score: overallScore,
    organs,
    summary,
    recommendations: recommendations.slice(0, 5),
    motivational_message: motivationalMessage,
    ai_source: 'demo_offline',
    disclaimer:
      'Offline Demo Mode: BODYVERSE is an educational visualization tool and does not provide medical diagnoses or clinically validated health assessments.',
  };

  return {
    ...formatAnalysisForDisplay(rawDemoPayload, { isDemo: true }),
    analyzedAt: new Date().toISOString(),
  };
}
