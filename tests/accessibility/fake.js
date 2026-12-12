export const useAppStore = (f) =>
  f({
    setUserRole: (r) => (window.role = r),
    currentUserRole: window.role,
    completeOnboarding: () => (window.done = true),
  });
export const useProfileStore = (f) => f({ initializeProfile: () => {}, addFamilyMember: () => {} });
export const useSelfiStore = (f) =>
  f({ repHistory: [{ jawOpeningPx: 6 }, { jawOpeningPx: 10 }], incrementSessionCount: () => {} });
export const getCameraStatus = async () => 'undetermined',
  getMicrophoneStatus = getCameraStatus,
  getLocationStatus = getCameraStatus,
  requestCamera = async () => true,
  requestMicrophone = async () => false,
  requestLocation = requestCamera;

export const useNavigation = () => ({ navigate: () => {} });
