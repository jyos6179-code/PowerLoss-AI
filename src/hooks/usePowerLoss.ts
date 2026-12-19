import { useContext } from 'react';
import { PowerLossContext } from '../context/PowerLossContext';

export function usePowerLoss() {
  const ctx = useContext(PowerLossContext);
  if (!ctx) {
    throw new Error('usePowerLoss must be used inside PowerLossProvider');
  }
  return ctx;
}
