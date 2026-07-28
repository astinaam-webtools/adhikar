import { useState, useEffect, useCallback } from 'react';
import * as Location from 'expo-location';
import { getGPSMode, saveLastKnownLocation, getLastKnownLocation } from '../utils/storage';

interface UseLocationReturn {
  location: Location.LocationObject | null;
  status: string;
  hasPermission: boolean;
  isCached: boolean;
  refresh: () => Promise<void>;
}

export function useLocation(): UseLocationReturn {
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [status, setStatus] = useState<string>('GPS স্থান নিশ্চিত করা হচ্ছে...');
  const [hasPermission, setHasPermission] = useState<boolean>(false);
  const [isCached, setIsCached] = useState<boolean>(false);

  const fetchLocation = useCallback(async () => {
    setStatus('GPS সংযোগ পাওয়ার চেষ্টা চলছে...');
    try {
      const { status: permStatus } = await Location.requestForegroundPermissionsAsync();
      if (permStatus !== 'granted') {
        setStatus('GPS অনুমতি দেওয়া হয়নি');
        setHasPermission(false);
        
        // Attempt cached fallback
        const cached = await getLastKnownLocation();
        if (cached) {
          setLocation({
            coords: {
              latitude: cached.latitude,
              longitude: cached.longitude,
              altitude: null,
              accuracy: null,
              altitudeAccuracy: null,
              heading: null,
              speed: null,
            },
            timestamp: new Date(cached.timestamp).getTime(),
          });
          setIsCached(true);
          setStatus(`শেষ জানা স্থান: ${cached.latitude.toFixed(4)}, ${cached.longitude.toFixed(4)}`);
        }
        return;
      }
      
      setHasPermission(true);

      // Apply GPS accuracy mode setting
      const gpsMode = await getGPSMode();
      let accuracySetting = Location.Accuracy.Balanced;
      if (gpsMode === 'high') {
        accuracySetting = Location.Accuracy.Highest;
      } else if (gpsMode === 'low') {
        accuracySetting = Location.Accuracy.Low;
      }

      const currentLoc = await Location.getCurrentPositionAsync({
        accuracy: accuracySetting,
      });

      setLocation(currentLoc);
      setIsCached(false);
      setStatus(
        `পজিশন: ${currentLoc.coords.latitude.toFixed(4)}, ${currentLoc.coords.longitude.toFixed(4)}`
      );

      // Save into cached location storage
      await saveLastKnownLocation(
        currentLoc.coords.latitude,
        currentLoc.coords.longitude
      );
    } catch (error) {
      console.error('Location fetch error:', error);

      // Fallback to cached location if live GPS fails
      const cached = await getLastKnownLocation();
      if (cached) {
        setLocation({
          coords: {
            latitude: cached.latitude,
            longitude: cached.longitude,
            altitude: null,
            accuracy: null,
            altitudeAccuracy: null,
            heading: null,
            speed: null,
          },
          timestamp: new Date(cached.timestamp).getTime(),
        });
        setIsCached(true);
        setStatus(`শেষ জানা স্থান: ${cached.latitude.toFixed(4)}, ${cached.longitude.toFixed(4)}`);
      } else {
        setStatus('GPS সংযোগ পাওয়া যায়নি');
      }
    }
  }, []);

  useEffect(() => {
    fetchLocation();
  }, [fetchLocation]);

  return {
    location,
    status,
    hasPermission,
    isCached,
    refresh: fetchLocation,
  };
}
