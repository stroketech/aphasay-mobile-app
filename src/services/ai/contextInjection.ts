import { PatientProfile, FamilyMember, ConversationSession } from '../../types/models';

function getTimeOfDay(): string {
  const hour = new Date().getHours();
  if (hour < 6) return 'late night';
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  if (hour < 21) return 'evening';
  return 'night';
}

function getDayOfWeek(): string {
  return new Date().toLocaleDateString('en-US', { weekday: 'long' });
}

export function buildContext(
  profile: PatientProfile | null,
  familyMembers: FamilyMember[],
  recentSessions: ConversationSession[],
): string {
  const parts: string[] = [];

  // Time context
  parts.push(`Current time: ${getTimeOfDay()}, ${getDayOfWeek()}`);

  if (!profile) return parts.join('\n');

  // Patient info
  parts.push(`Patient: ${profile.name}`);
  if (profile.aphasiaType) parts.push(`Aphasia type: ${profile.aphasiaType}`);
  if (profile.severity) parts.push(`Severity: ${profile.severity}`);

  // Family context
  if (familyMembers.length > 0) {
    const names = familyMembers.map((m) => `${m.name} (${m.relationship})`).join(', ');
    parts.push(`Family: ${names}`);
  }

  // Daily routine context
  const timeOfDay = getTimeOfDay();
  const routine = profile.dailyRoutine;

  if (timeOfDay === 'morning' && routine.wakeTime) {
    parts.push(`Morning routine - wake time: ${routine.wakeTime}`);
    if (routine.medications.length > 0) {
      const morningMeds = routine.medications
        .filter((m) => m.time.includes('morning') || m.time.includes('AM'))
        .map((m) => `${m.name} (${m.dosage})`);
      if (morningMeds.length > 0) parts.push(`Morning medications: ${morningMeds.join(', ')}`);
    }
  }

  // Common needs
  if (profile.commonNeeds.length > 0) {
    parts.push(`Common needs: ${profile.commonNeeds.join(', ')}`);
  }

  // Recent conversation topics
  if (recentSessions.length > 0) {
    const recentTopics = recentSessions
      .slice(0, 5)
      .flatMap((s) => s.contextTags)
      .filter((tag, idx, arr) => arr.indexOf(tag) === idx)
      .slice(0, 5);
    if (recentTopics.length > 0) {
      parts.push(`Recent topics: ${recentTopics.join(', ')}`);
    }
  }

  return parts.join('\n');
}
