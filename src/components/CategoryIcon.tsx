import {
  Utensils,
  ShoppingBag,
  Car,
  Receipt,
  HeartPulse,
  Plane,
  Film,
  GraduationCap,
  Layers,
} from 'lucide-react';
import { CATEGORIES_DATA } from '../types/expense';

interface CategoryIconProps {
  category: string;
  size?: number;
  boxSize?: number;
}

export function getCategoryLabel(category: string): string {
  const key = (category || 'other').toLowerCase();
  const found = CATEGORIES_DATA.find((c) => c.id === key);
  if (found) return found.name;
  if (key === 'coffee' || key === 'restaurant') return 'Food & Dining';
  return 'Other';
}

export function CategoryIcon({
  category,
  size = 16,
  boxSize = 36,
}: CategoryIconProps) {
  const key = (category || 'other').toLowerCase();
  const meta =
    CATEGORIES_DATA.find((c) => c.id === key) || CATEGORIES_DATA[CATEGORIES_DATA.length - 1];

  const renderGlyph = () => {
    const props = { size, color: meta.iconColor, strokeWidth: 1.8 };
    switch (key) {
      case 'food':
      case 'coffee':
      case 'restaurant':
        return <Utensils {...props} />;
      case 'shopping':
        return <ShoppingBag {...props} />;
      case 'transport':
        return <Car {...props} />;
      case 'bills':
        return <Receipt {...props} />;
      case 'health':
        return <HeartPulse {...props} />;
      case 'travel':
        return <Plane {...props} />;
      case 'entertainment':
        return <Film {...props} />;
      case 'education':
        return <GraduationCap {...props} />;
      default:
        return <Layers {...props} />;
    }
  };

  return (
    <div
      style={{
        width: boxSize,
        height: boxSize,
        borderRadius: 10,
        backgroundColor: meta.badgeBgColor,
        border: '1px solid rgba(255, 255, 255, 0.06)',
        display: 'grid',
        placeItems: 'center',
        flexShrink: 0,
      }}
      aria-hidden="true"
    >
      {renderGlyph()}
    </div>
  );
}
