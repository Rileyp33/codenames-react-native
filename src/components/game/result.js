import React from 'react'
import { Animated, Image, StyleSheet, Text, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { images } from '../../utils/images'
import { colors, fonts } from '../../utils/styles'
import { cupStatus } from './cupBar'

const looks = {
  'Red team wins!': {
    art: 'red_agent',
    from: colors['red-agent-light'],
    to: '#6d0f00'
  },
  'Blue team wins!': {
    art: 'blue_agent',
    from: colors['blue-agent-light'],
    to: '#060f3d'
  },
  'Assassin contacted. Game over.': {
    art: 'black_agent',
    title: 'Assassin contacted',
    from: '#333333',
    to: colors.black
  }
}

export class Result extends React.Component {
  constructor(props) {
    super(props)
    this.entrance = new Animated.Value(0)
    this.state = { height: 150, width: 400 }
  }

  componentDidMount() {
    if (this.props.result) this.enter()
  }

  componentDidUpdate(previous) {
    if (this.props.result && !previous.result) this.enter()
  }

  // Waits for the last card to finish turning over.
  enter = () => {
    Animated.spring(this.entrance, {
      toValue: 1,
      delay: 350,
      friction: 7,
      tension: 50,
      useNativeDriver: true
    }).start()
  }

  detail = () => {
    const { party, assassinTeam, countdown, nextGameId, askAssassin } = this.props
    if (countdown !== null) return 'Your party is moving on'
    if (nextGameId) return 'New game ready'
    if (askAssassin) return 'Who hit the assassin?'
    if (assassinTeam) return `Point to ${assassinTeam === 'red' ? 'Blue' : 'Red'}`
    if (this.props.result.startsWith('Assassin')) return 'Game over'
    return party ? cupStatus(party) : 'Mission complete'
  }

  render() {
    const { result, orientation } = this.props
    const portrait = orientation === 'portrait'
    const look = looks[result]
    if (!look) return <View style={styles.space} />

    // Small phones leave little room here.
    const compact = this.state.height < 95 || this.state.width < 260
    const slide = this.entrance.interpolate({ inputRange: [0, 1], outputRange: [60, 0] })
    return (
      <View style={[styles.space, { marginLeft: portrait ? 3 : 12 }]}>
        <Animated.View
          onLayout={({ nativeEvent }) => this.setState({
            height: nativeEvent.layout.height,
            width: nativeEvent.layout.width
          })}
          style={[styles.banner, portrait ? styles.portrait : styles.landscape, {
          opacity: this.entrance,
          transform: [{ translateX: slide }]
        }]}>
          <LinearGradient
            colors={[look.from, look.to]}
            locations={[0.45, 1]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.artWrapper}>
            <Image source={images[look.art]} style={styles.art} />
            <LinearGradient
              colors={[look.from, `${look.from}00`]}
              start={{ x: 0, y: 0 }}
              end={{ x: 0.7, y: 0 }}
              style={StyleSheet.absoluteFill}
            />
          </View>
          <View style={styles.copy}>
            <Text style={[styles.title, { fontSize: compact ? 16 : portrait ? 20 : 23 }]}>{look.title || result}</Text>
            {compact ? null : <View style={styles.rule} />}
            <Text style={styles.detail}>{this.detail()}</Text>
          </View>
        </Animated.View>
      </View>
    )
  }
}

const styles = StyleSheet.create({
  space: { flex: 1, marginTop: 10, marginRight: 3 },
  banner: { borderRadius: 8, overflow: 'hidden', justifyContent: 'center' },
  portrait: { flex: 1, maxHeight: 130 },
  landscape: { flexShrink: 1, height: 150 },
  artWrapper: { position: 'absolute', top: 0, bottom: 0, right: 0, width: '55%' },
  art: { width: '100%', height: '100%', resizeMode: 'cover' },
  copy: { paddingHorizontal: 16, width: '68%' },
  title: {
    color: 'white',
    fontFamily: fonts.headers,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: 0.5
  },
  rule: { width: 34, height: 3, borderRadius: 2, backgroundColor: 'white', marginVertical: 7, opacity: 0.85 },
  detail: { color: 'white', fontFamily: fonts.main, fontWeight: 'bold', fontSize: 13, opacity: 0.9 }
})
