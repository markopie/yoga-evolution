// src/services/coachService.js — AI coach client (Phase 1 MVP).
// Talks to the yoga-coach edge function; secrets never reach the browser.
import { supabase } from './supabaseClient.js';
import { readPreference } from './profilePreferences.js';

export const COACH_RECOMMENDATION_KEY = 'yogaCoachRecommendationV1';

export function coachUnavailableReason() {
    if (!supabase) return 'The coach service is not configured.';
    if (!navigator.onLine) return 'The coach needs an internet connection.';
    if (!import.meta.env.VITE_SUPABASE_URL) return 'The coach service is not configured.';
    return null;
}

export function defaultCoachProfile() {
    return {
        experienceLevel: readPreference('coachExperienceLevel', '') || '',
        goals: readPreference('coachGoals', '') || '',
        sessionMinutes: readPreference('coachSessionMinutes', '') || '',
        daysPerWeek: readPreference('coachDaysPerWeek', '') || '',
        injuries: readPreference('coachInjuries', '') || '',
    };
}

async function authedFetch(path, options = {}) {
    if (!supabase) throw new Error(coachUnavailableReason() || 'Coach unavailable');
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData?.session?.access_token;
    if (!token) throw new Error('Open a profile to use the coach.');
    const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/${path}`, {
        ...options,
        headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
            ...(options.headers || {}),
        },
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok) {
        throw new Error(payload?.error || `The coach is unavailable right now (${response.status}).`);
    }
    return payload;
}

export async function requestCoachRecommendation(checkIn) {
    return authedFetch('yoga-coach', {
        method: 'POST',
        body: JSON.stringify({ checkIn, coachProfile: defaultCoachProfile() }),
    });
}

export async function submitCoachFeedback(recommendationId, traceId, feedback) {
    if (!recommendationId) return;
    try {
        await supabase
            .from('coach_recommendations')
            .update({ feedback })
            .eq('id', recommendationId);
    } catch (error) {
        console.warn('[Coach] Feedback save failed:', error);
    }
    if (!traceId || !supabase) return;
    try {
        await authedFetch('yoga-coach', {
            method: 'POST',
            headers: { 'X-Coach-Action': 'feedback' },
            body: JSON.stringify({
                feedback: { traceId, value: feedback, recommendationId },
            }),
        });
    } catch (error) {
        console.warn('[Coach] Feedback trace failed:', error);
    }
}

export async function fetchCoachPlan() {
    if (!supabase) return [];
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData?.session || !window.currentUserId) return [];
    const { data, error } = await supabase
        .from('coach_plans')
        .select('id, course_id, title, reason, modification_tip, status, created_at, completed_at')
        .eq('user_id', window.currentUserId)
        .order('created_at', { ascending: true })
        .limit(20);
    if (error) {
        console.warn('[Coach] Plan fetch failed:', error);
        return [];
    }
    return data || [];
}

export async function addToCoachPlan(session) {
    if (!supabase) throw new Error('Open a profile to save a plan.');
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData?.session) throw new Error('Open a profile to save a plan.');
    const row = {
        course_id: String(session.course_id),
        title: session.title || `Class ${session.course_id}`,
        reason: session.reason || null,
        modification_tip: session.modification_tip || null,
    };
    const { error } = await supabase
        .from('coach_plans')
        .upsert(row, { onConflict: 'user_id,course_id', ignoreDuplicates: true });
    if (error) throw error;
}

export async function removeFromCoachPlan(planId) {
    if (!supabase) return;
    const { error } = await supabase.from('coach_plans').delete().eq('id', planId);
    if (error) throw error;
}

export async function setCoachPlanStatus(planId, status) {
    if (!supabase) return;
    const patch = { status, completed_at: status === 'completed' ? new Date().toISOString() : null };
    const { error } = await supabase.from('coach_plans').update(patch).eq('id', planId);
    if (error) throw error;
}

export function countPracticedSessions(plan, completionHistory) {
    // completionHistory: entries with title + iso/ts (window.completionHistory or serverHistoryCache).
    const completions = Array.isArray(completionHistory)
        ? completionHistory
        : Object.entries(completionHistory || {}).flatMap(([title, dates]) => (Array.isArray(dates) ? dates.map((d) => ({ title, ts: d })) : []));
    return plan.reduce((total, item) => {
        const done = completions.filter((c) => c.title && c.title === item.title).length;
        return total + Math.min(done, item.status === 'completed' ? 1 : done);
    }, 0);
}

export function saveLocalRecommendation(payload) {
    try { localStorage.setItem(COACH_RECOMMENDATION_KEY, JSON.stringify(payload)); } catch { /* best effort */ }
}

export function loadLocalRecommendation() {
    try {
        const parsed = JSON.parse(localStorage.getItem(COACH_RECOMMENDATION_KEY) || 'null');
        return parsed && Array.isArray(parsed.recommended_sessions) ? parsed : null;
    } catch { return null; }
}
