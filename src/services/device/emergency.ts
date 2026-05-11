import { Linking, Platform } from 'react-native';
import * as SMS from 'expo-sms';
import { CheckConstants } from '../../config/constants';
import { TriageSession, CheckResult, CheckType, CheckOutcome } from '../../types/models';
import { AppLocation } from './location';

/**
 * Collect all flagged check results from a triage session.
 */
function getFlaggedResults(session: TriageSession): CheckResult[] {
  const results: CheckResult[] = [];
  if (session.faceResult && session.faceResult.outcome === CheckOutcome.Abnormal) {
    results.push(session.faceResult);
  }
  if (session.armResult && session.armResult.outcome === CheckOutcome.Abnormal) {
    results.push(session.armResult);
  }
  if (session.speechResult && session.speechResult.outcome === CheckOutcome.Abnormal) {
    results.push(session.speechResult);
  }
  return results;
}

/**
 * Initiates a phone call to emergency services.
 */
export async function callEmergencyServices(): Promise<void> {
  const url = Platform.OS === 'ios'
    ? `tel://${CheckConstants.emergencyNumber}`
    : `tel:${CheckConstants.emergencyNumber}`;

  const canOpen = await Linking.canOpenURL(url);
  if (canOpen) {
    await Linking.openURL(url);
  }
}

/**
 * Build SMS body with symptoms and location.
 */
export function buildSMSBody(session: TriageSession, location: AppLocation | null): string {
  let body = 'POSSIBLE STROKE ALERT\n\n';
  body += 'I just ran an AphaSay self-FAST check and it flagged potential stroke signs.\n\n';

  const flagged = getFlaggedResults(session);
  if (flagged.length > 0) {
    body += 'Flagged signs:\n';
    for (const result of flagged) {
      body += `- ${result.type}: ${result.details}\n`;
    }
    body += '\n';
  }

  const startTime = new Date(session.startTime);
  body += `Time of check: ${startTime.toLocaleDateString()} ${startTime.toLocaleTimeString()}\n`;

  if (location) {
    const lat = location.latitude.toFixed(6);
    const lon = location.longitude.toFixed(6);
    body += `\nLocation: ${lat}, ${lon}\n`;

    const mapsUrl = Platform.OS === 'ios'
      ? `https://maps.apple.com/?ll=${lat},${lon}`
      : `https://maps.google.com/?q=${lat},${lon}`;
    body += `Maps: ${mapsUrl}\n`;
  }

  body += `\nPlease call ${CheckConstants.emergencyNumber} if you haven't already.`;
  return body;
}

/**
 * Build a script the bystander can read to the 911 dispatcher.
 */
export function buildDispatcherScript(session: TriageSession, location: AppLocation | null): string {
  let script = 'Read this to the dispatcher:\n\n';
  script += '"I think I may be having a stroke.\n\n';

  const flagged = getFlaggedResults(session);
  const byType = new Map<CheckType, CheckResult>();
  for (const r of flagged) byType.set(r.type, r);

  const face = byType.get(CheckType.Face);
  if (face) {
    const pct = face.rawScore !== undefined
      ? ` (mouth/eye asymmetry ${(face.rawScore * 100).toFixed(0)}%)`
      : '';
    script += `My face is drooping on one side${pct}.\n`;
  }
  const arms = byType.get(CheckType.Arms);
  if (arms) {
    const pct = arms.rawScore !== undefined
      ? ` (wrist drift ${(arms.rawScore * 100).toFixed(0)}%)`
      : '';
    script += `One of my arms drifts down when I raise both${pct}.\n`;
  }
  const speech = byType.get(CheckType.Speech);
  if (speech) {
    const pct = speech.rawScore !== undefined
      ? ` (speech only ${(speech.rawScore * 100).toFixed(0)}% similar to the target phrase)`
      : '';
    script += `My speech is slurred or difficult to understand${pct}.\n`;
  }

  if (location) {
    script += `\nI am located at coordinates ${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}.\n`;
  }

  script += '\nPlease send help immediately."';
  return script;
}

/**
 * Send emergency SMS via expo-sms.
 */
export async function sendEmergencySMS(
  phoneNumbers: string[],
  body: string,
): Promise<boolean> {
  const isAvailable = await SMS.isAvailableAsync();
  if (!isAvailable) return false;

  const { result } = await SMS.sendSMSAsync(phoneNumbers, body);
  return result === 'sent';
}
