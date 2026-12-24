import React from 'react'
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { Icon } from '../../components/global/elements'
import { colors, fonts } from '../../utils/styles'

const GOLD = '#e0b13c'

// Blue fills from the left and red from the right. The middle segment is the
// one both teams need, so whoever reaches it takes the cup.
export const cupStatus = ({ blue_wins, red_wins, target }) => {
  const lead = Math.abs(blue_wins - red_wins)
  const leader = blue_wins > red_wins ? 'Blue' : 'Red'
  if (Math.max(blue_wins, red_wins) >= target) return `${leader} takes the cup!`
  if (blue_wins + red_wins === 0) return `New cup, first to ${target}`
  if (blue_wins === target - 1 && lead === 0) return 'Next win takes the cup'
  if (Math.max(blue_wins, red_wins) === target - 1) return `${leader} needs one more`
  return lead === 0 ? 'All square' : `${leader} ${lead} up`
}

export const hasScore = (party) => (
  !!party && party.blue_wins + party.red_wins + party.blue_cups + party.red_cups > 0
)

class Segment extends React.Component {
  constructor(props) {
    super(props)
    this.pop = new Animated.Value(1)
  }

  componentDidMount() {
    if (this.props.fresh) this.celebrate()
  }

  componentDidUpdate(previous) {
    if (this.props.team && !previous.team) this.celebrate()
  }

  celebrate = () => {
    this.pop.setValue(0)
    Animated.spring(this.pop, { toValue: 1, friction: 4, tension: 60, useNativeDriver: true }).start()
  }

  render() {
    const { team, middle, isDarkMode } = this.props
    const empty = isDarkMode ? '#4d4d4d' : '#b4b4b4'
    const slant = [{ skewX: '-18deg' }]
    return (
      <View style={[styles.segment, middle && styles.middle, { backgroundColor: empty, transform: slant }]}>
        {team ? (
          <Animated.View
            style={[StyleSheet.absoluteFill, styles.fill, {
              backgroundColor: colors[`${team}-agent-light`],
              transform: [{ scaleY: this.pop }]
            }]}
          />
        ) : null}
        {middle ? (
          <View style={{ transform: [{ skewX: '18deg' }] }}>
            <Icon type='material-community' name='trophy' size={18} color={team ? GOLD : isDarkMode ? '#c4c4c4' : '#6a6a6a'} />
          </View>
        ) : null}
      </View>
    )
  }
}

const Side = ({ team, wins, cups, isDarkMode }) => (
  <View style={[styles.side, team === 'red' && styles.sideRight]}>
    <View style={[styles.wins, { backgroundColor: colors[`${team}-agent`] }]}>
      <Text style={styles.winsText} accessibilityLabel={`${team} wins ${wins}`}>{wins}</Text>
    </View>
    {cups > 0 ? (
      <View style={styles.cups}>
        <Icon type='material-community' name='trophy' size={13} color={GOLD} />
        <Text style={[styles.cupsText, { color: isDarkMode ? colors.white : colors.black }]}>{cups}</Text>
      </View>
    ) : null}
  </View>
)

export const CupBar = ({ party, isDarkMode, onReset }) => {
  // Skipping the pop when a page loads keeps it for wins that just happened.
  const mounted = React.useRef(false)
  const visible = hasScore(party)
  React.useEffect(() => { if (party) mounted.current = true }, [!!party])
  if (!visible) return null

  const { blue_wins, red_wins, blue_cups, red_cups, target } = party
  const count = target * 2 - 1
  const teamAt = (i) => i < blue_wins ? 'blue' : i >= count - red_wins ? 'red' : null
  const text = { color: isDarkMode ? colors.white : colors.darkGray }

  return (
    <View style={styles.wrapper}>
      <View style={styles.row}>
        <Side team='blue' wins={blue_wins} cups={blue_cups} isDarkMode={isDarkMode} />
        <View style={styles.track}>
          {Array.from({ length: count }, (_, i) => (
            <Segment
              key={i}
              team={teamAt(i)}
              middle={i === target - 1}
              fresh={mounted.current}
              isDarkMode={isDarkMode}
            />
          ))}
        </View>
        <Side team='red' wins={red_wins} cups={red_cups} isDarkMode={isDarkMode} />
      </View>
      <TouchableOpacity
        style={styles.caption}
        onPress={onReset}
        hitSlop={{ top: 4, bottom: 8, left: 20, right: 20 }}
        accessibilityRole='button'
        accessibilityLabel='Reset score'>
        <Text style={[styles.captionText, text]}>{cupStatus(party)}</Text>
        <Icon type='material-community' name='restart' size={13} color={text.color} containerStyle={styles.resetIcon} />
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    paddingTop: 8,
    paddingHorizontal: 4,
    zIndex: 1
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  side: { flexDirection: 'row', alignItems: 'center' },
  sideRight: { flexDirection: 'row-reverse' },
  wins: {
    minWidth: 30,
    height: 24,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center'
  },
  winsText: { color: 'white', fontFamily: fonts.main, fontWeight: 'bold', fontSize: 15 },
  cups: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 5 },
  cupsText: { fontFamily: fonts.main, fontWeight: 'bold', fontSize: 12, marginLeft: 2 },
  track: { flex: 1, flexDirection: 'row', alignItems: 'center', marginHorizontal: 9 },
  segment: {
    flex: 1,
    height: 16,
    marginHorizontal: 1.5,
    borderRadius: 2,
    alignItems: 'center',
    justifyContent: 'center'
  },
  middle: { flex: 1.3, height: 24 },
  fill: { borderRadius: 2 },
  caption: { flexDirection: 'row', alignSelf: 'center', alignItems: 'center', paddingTop: 3 },
  captionText: {
    fontFamily: fonts.main,
    fontWeight: 'bold',
    fontSize: 11,
    letterSpacing: 0.8,
    textTransform: 'uppercase'
  },
  resetIcon: { marginLeft: 5, opacity: 0.7 }
})
