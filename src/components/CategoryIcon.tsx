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

export function CategoryIcon({
  category,
  size = 20,
  boxSize = 44,
}: CategoryIconProps) {
  const key = (category || 'other').toLowerCase();
  const meta =
    CATEGORIES_DATA.find((c) => c.id === key) || CATEGORIES_DATA[CATEGORIES_DATA.length - 1];

  const renderGlyph = () => {
    switch (key) {
      case 'food':
      case 'coffee':
      case 'restaurant':
        return <Utensils size={size} color={meta.iconColor} />;
      case 'shopping':
        return <ShoppingBag size={size} color={meta.iconColor} />;
      case 'transport':
        return <Car size={size} color={meta.iconColor} />;
      case 'bills':
        return <Receipt size={size} color={meta.iconColor} />;
      case 'health':
        return <HeartPulse size={size} color={meta.iconColor} />;
      case 'travel':
        return <Plane size={size} color={meta.iconColor} />;
      case 'entertainment':
        return <Film size={size} color={meta.iconColor} />;
      case 'education':
        return <GraduationCap size={size} color={meta.iconColor} />;
      default:
        return <Layers size={size} color={meta.iconColor} />;
    }
  };

  return (
    <div
      style={{
        width: boxSize,
        height: boxSize,
        borderRadius: 14,
        backgroundColor: meta.badgeBgColor,
        border: '1px solid rgba(255,255,255,0.08)',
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
