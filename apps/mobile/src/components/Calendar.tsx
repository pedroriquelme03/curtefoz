import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/theme';
import { formatDate, iso, MONTHS, weekday } from '@/trip';

/** Calendário de um mês. Feito aqui para funcionar igual no iPhone, no Android e na web. */
export function Calendar({ min, max, onPick }: { min: string; max: string; onPick: (date: string) => void }) {
  const [month, setMonth] = useState(min.slice(0, 7));
  const [y, m] = month.split('-').map(Number);
  const blanks = weekday(iso(y, m, 1));
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const move = (step: number) => {
    const date = new Date(Date.UTC(y, m - 1 + step, 1));
    setMonth(date.toISOString().slice(0, 7));
  };
  const arrow = (step: -1 | 1, disabled: boolean) => (
    <Pressable onPress={() => move(step)} disabled={disabled} accessibilityRole="button" accessibilityState={{ disabled }}
      accessibilityLabel={step < 0 ? 'Mês anterior' : 'Próximo mês'} style={[styles.arrow, disabled && { opacity: 0.25 }]}>
      <MaterialCommunityIcons name={step < 0 ? 'chevron-left' : 'chevron-right'} size={26} color={colors.green} />
    </Pressable>
  );

  return (
    <View style={styles.box}>
      <View style={styles.head}>
        {arrow(-1, month <= min.slice(0, 7))}
        <Text style={styles.title} accessibilityLiveRegion="polite">{`${MONTHS[m - 1]} ${y}`}</Text>
        {arrow(1, month >= max.slice(0, 7))}
      </View>
      <View style={styles.grid}>
        {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => <Text key={i} style={[styles.cell, styles.week]} aria-hidden>{d}</Text>)}
        {Array.from({ length: blanks }, (_, i) => <View key={`b${i}`} style={styles.cell} />)}
        {Array.from({ length: days }, (_, i) => {
          const date = iso(y, m, i + 1);
          const disabled = date < min || date > max;
          return (
            <Pressable key={date} onPress={() => onPick(date)} disabled={disabled} accessibilityRole="button"
              accessibilityState={{ disabled }} accessibilityLabel={formatDate(date)}
              style={({ pressed }) => [styles.cell, styles.day, pressed && { backgroundColor: colors.greenSoft }]}>
              <Text style={[styles.dayText, disabled && { color: '#A9B8B0' }]}>{i + 1}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { padding: 8 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.strong, fontSize: 16, color: colors.ink, textTransform: 'capitalize' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, alignItems: 'center', justifyContent: 'center' },
  week: { paddingVertical: 6, textAlign: 'center', fontFamily: fonts.medium, fontSize: 12, color: colors.muted },
  day: { height: 42, borderRadius: 21 },
  dayText: { fontFamily: fonts.medium, fontSize: 15, color: colors.ink },
});
