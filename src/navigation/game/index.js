import React from 'react'
import { images } from '../../utils/images'
import { createConsumer } from '../../utils/cable'
import { View, Image, Dimensions, ImageBackground, Alert, StatusBar } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import Card from '../../components/game/card'
import { Result } from '../../components/game/result'
import { GameData } from '../../components/game/gameData'
import { GameboardButtons } from '../../components/game/gameboardButtons'
import { Scoreboard } from '../../components/game/scoreboard'
import NextGame from '../../components/game/nextGame'
import { CupBar } from '../../components/game/cupBar'
import { apiCall, BASE_URL, CABLE_URL } from '../../utils/requests'
import { colors, fonts } from '../../utils/styles'
import { ScaledSheet } from 'react-native-size-matters'
import axios from 'axios'

const COUNTDOWN = 5

export default class GameScreen extends React.Component {
  constructor(props) {
    super(props)
    this.state = {
      role: this.props.navigation.getParam('role'),
      isDarkMode: this.props.screenProps.isDarkMode,
      cells: null,
      red_score: 0,
      red_total: 0,
      blue_score: 0,
      blue_total: 0,
      assassin: 0,
      result: null,
      party: null,
      assassin_team: null,
      next_game_id: null,
      countdown: null,
      busy: false,
      revealed: false,
      timer: false,
      orientation: 'portrait'
    }

    this.gameId = this.props.navigation.getParam('gameId')
    this.codename = this.props.navigation.getParam('codename')

    this.positions = [
      [0, 1, 2, 3, 4],
      [5, 6, 7, 8, 9],
      [10, 11, 12, 13, 14],
      [15, 16, 17, 18, 19],
      [20, 21, 22, 23, 24]
    ]

    this.cable = createConsumer(CABLE_URL)
  }

  componentDidMount() {

    this.getGame()
    const dim = Dimensions.get('screen')
    this.setState({ 
      orientation: (dim.height >= dim.width) ? 'portrait' : 'landscape' 
    })

    this.dimensionListener = Dimensions.addEventListener('change', () => {
      this.setState({
        orientation: this.isPortrait() ? 'portrait' : 'landscape'
      })
    })

    this.gameChannel = this.cable.subscriptions.create(
      {
        channel: 'GameChannel', 
        game_id: this.gameId,
        codename: this.codename
      },
      {
        connected: this.getGame, // also catches up after a dropped connection
        disconnected: () => console.log("GameChannel disconnected"),
        received: data => {
          this.handleDataReceipt(data)
        }
      }
    )

    this.timerChannel = this.cable.subscriptions.create(
      {
        channel: 'TimerChannel',
        timer_id: this.gameId,
        codename: this.codename
      },
      {
        connected: () => console.log("GameChannel connected"),
        disconnected: () => console.log("GameChannel disconnected"),
        received: data => {
        }
      }
    )
  }

  componentWillUnmount() {
    this.unmounted = true
    clearInterval(this.countdownTimer)
    this.dimensionListener.remove()
    this.cable.disconnect()
  }

  isPortrait = () => {
    const dim = Dimensions.get('screen');
    return dim.height >= dim.width;
  };

  getGame = async () => {
    await axios.get(BASE_URL + `local_games/${this.gameId}`, { 
      params: { 
        codename: this.codename 
      }, 
      headers: { 
        'content-type': 'application/JSON'
      } 
    })
    .then((response) => {
      if (!this.unmounted) this.setState({ ...response.data })
    })
    .catch(() => {
      if (!this.unmounted && !this.state.cells) {
        Alert.alert('Network Error', 'Please check your connection and try again', [
          { text: 'Try again', onPress: this.getGame }
        ])
      }
    })
  }

  // Being told live starts the countdown. Anyone who was away finds
  // next_game_id when getGame runs on reconnecting, and gets a button instead.
  handleDataReceipt = (data) => {
    const moving = data.next_game_id
      && String(data.next_game_id) !== String(this.gameId)
      && data.next_game_id !== this.state.next_game_id
    if (data.next_game_id && String(data.next_game_id) === String(this.gameId)) delete data.next_game_id
    this.setState({ ...data })
    if (moving) this.startCountdown()
  }

  startCountdown = () => {
    clearInterval(this.countdownTimer)
    this.setState({ countdown: COUNTDOWN })
    this.countdownTimer = setInterval(() => {
      if (this.state.countdown > 1) {
        this.setState({ countdown: this.state.countdown - 1 })
      } else if (this.props.navigation.isFocused()) {
        this.joinNextGame()
      } else {
        this.stay() // reading the rules, say: leave the button for later
      }
    }, 1000)
  }

  stay = () => {
    clearInterval(this.countdownTimer)
    this.setState({ countdown: null })
  }

  joinNextGame = () => {
    clearInterval(this.countdownTimer)
    this.props.navigation.moveToGame(this.state.next_game_id, this.codename)
  }

  partyAction = async (action, body = {}) => {
    this.setState({ busy: true })
    try {
      const { data } = await apiCall(
        JSON.stringify({ codename: this.codename, ...body }), 'post', `local_games/${this.gameId}/${action}`
      )
      return data
    } catch (error) {
      if (!this.unmounted) Alert.alert('Network Error', 'Please check your connection and try again')
    } finally {
      if (!this.unmounted) this.setState({ busy: false })
    }
  }

  // The server gives everyone in the party the same next game.
  nextGame = async () => {
    const game = await this.partyAction('next_game')
    if (game && !this.unmounted) {
      clearInterval(this.countdownTimer)
      this.props.navigation.moveToGame(game.game_id, game.codename)
    }
  }

  askAssassin = () => {
    const { result, party, assassin_team, next_game_id } = this.state
    return !!result && result.startsWith('Assassin') && !!party && !assassin_team && !next_game_id
  }

  assassinHitBy = async (team) => {
    const state = await this.partyAction('assassin_team', { team })
    if (state && !this.unmounted) this.setState({ ...state })
  }

  resetScore = () => {
    Alert.alert('Reset the score?', 'This clears wins and cups for everyone in your party', [
      { text: 'Reset', onPress: () => this.partyAction('reset_score') },
      { text: 'Cancel', style: 'cancel' }
    ])
  }

  handleFlip = (id) => {
    if (this.state.role === 'operative') {
      const sent = this.gameChannel.send({
        cell_id: id
      })
      if (!sent) {
        Alert.alert('Reconnecting', 'Give it a second and tap the card again')
        return
      }
      this.timerChannel.send({
        resetId: `${id}` 
      })
    }
  }

  // Only turns the cards over on this screen: the score and what the teams
  // actually found stay as they were. Ignores a double tap mid-flip.
  toggleReveal = () => {
    if (!this.state.result || Date.now() - (this.lastReveal || 0) < 600) return
    this.lastReveal = Date.now()
    this.setState({ revealed: !this.state.revealed })
  }

  isRevealed = () => this.state.revealed && !!this.state.result

  setRole = () => {
    if (this.state.role === "spymaster") {
      this.setState({ role: "operative" })
    } else {
        Alert.alert(
          'Are you sure you want to view the Spymaster key?',
          null,
          [
            { text: 'Show key', onPress: () => this.setState({ role: "spymaster" }) },
            {
              text: 'Cancel',
              style: 'cancel',
            }
          ],
          { cancelable: false },
        );  
    }
  }

  renderRow = (rowIndexes) => {
    let orderedDeck = this.state.cells.sort((a, b) => a.position - b.position)
    let row = rowIndexes.map((i) => {
      return orderedDeck[i]
    })

    const revealed = this.isRevealed()
    // The reveal shows everyone the agents, spymasters included.
    const state = revealed ? { ...this.state, role: 'operative' } : this.state
    return row.map((card) => {
      const found = card.flipped_status === 'up'
      return (
        <Card
          key={card.word}
          role={state.role}
          found={found}
          onPress={() => { this.handleFlip(card.cell_id) }}
          cardStyle={style(state).card}
          imageStyle={style(state).cardImage}
          flippedSpymasterImageStyle={style(state).flippedSpymasterImage}
          textStyle={
            (found || revealed) ?
              style(state).flippedText 
              : style(state).cardText
          }
          value={card.word}
          color={card.color}
          flippedStatus={found || revealed ? 'up' : 'down'}
          orientation={this.state.orientation}
          isDarkMode={this.state.isDarkMode}
        />
      )
    })
  }

  renderDeck = (positions) => {
    return positions.map((row, i) => {
      return (
        <View key={i} style={style().row}>
          {this.renderRow(row)}
        </View>
      )
    })
  }

  renderLogo = () => {
    const logoUri = this.state.isDarkMode ? 'codenames_logo_white' : 'codenames_logo_blue'
    return (
      <View style={style(this.state).logoWrapper}>
        <Image
          source={images[logoUri]}
          style={style(this.state).logo}
        />
      </View>
    )
  }

  renderScoreboard = () => {
    if (typeof this.state.blue_score !== 'undefined') {
      return (
        <Scoreboard
          scoreboardStyle={style(this.state).scoreboard}
          redStyle={style(this.state).redBoard} 
          blueStyle={style(this.state).blueBoard}
          textStyle={style(this.state).scoreboardText} 
          redScore={this.state.red_score}
          redTotal={this.state.red_total}
          blueScore={this.state.blue_score}
          blueTotal={this.state.blue_total}
          timerWrapper={style(this.state).timerWrapper}
          iconSize={26}
          gameId={this.gameId}
          codename={this.codename}
          cable={this.cable}
          orientation={this.state.orientation}
          isDarkMode={this.state.isDarkMode}
        />
      )
    }
  }

  renderButtons = () => {
    return (
      <GameboardButtons 
        buttonsWrapper={style(this.state).buttonsWrapper}
        buttonContainer={style(this.state).buttonContainer}
        buttonStyle={style(this.state).button}
        buttonTitle={style(this.state).buttonTitle}
        orientation={this.state.orientation}
        goHome={() => this.props.navigation.navigate('Home')}
        setRole={this.setRole}
        gameOver={!!this.state.result}
        revealed={this.isRevealed()}
        onReveal={this.toggleReveal}
        navigation={this.props.navigation}
        iconColor={
          this.state.isDarkMode
            ? colors.black
            : colors.lightGray
        }
      />
    )
  }

  renderGameData = () => {
    return (
      <GameData 
        dataWrapper={style(this.state).dataWrapper}
        idWrapper={style(this.state).idWrapper}
        codeWrapper={style(this.state).codeWrapper}
        textStyle={style(this.state).gameDataText}
        gameId={this.gameId}
        codename={this.codename}
      />
    )
  }

  renderNextGame = () => {
    return (
      <NextGame
        orientation={this.state.orientation}
        navigation={this.props.navigation}
        isDarkMode={this.state.isDarkMode}
        askAssassin={this.askAssassin()}
        nextGameId={this.state.next_game_id}
        countdown={this.state.countdown}
        busy={this.state.busy}
        onAssassin={this.assassinHitBy}
        onNext={this.nextGame}
        onJoin={this.joinNextGame}
        onStay={this.stay}
      />
    )
  }

  renderResult = () => {
    return (
      <Result 
        orientation={this.state.orientation}
        result={this.state.result}
        assassinTeam={this.state.assassin_team}
        party={this.state.party}
        askAssassin={this.askAssassin()}
        nextGameId={this.state.next_game_id}
        countdown={this.state.countdown}
      />
    )
  }

  renderAssassin = () => {
    return (
      <Image
        source={require('../../assets/images/Assassin.png')}
        style={style(this.state).assassin}>
      </Image>
    )
  }

  render() {
    const backgroundUri = this.state.isDarkMode ? 'black_textured_background' : 'white_textured_background'
    return (
      <>
        <SafeAreaView style={style().safeArea}>
          <StatusBar barStyle="light-content" />
          <ImageBackground
            source={images[backgroundUri]}
            style={style().imageBackgroundFull}
            imageStyle={style().imageStyleFull}>
            <View style={style(this.state).screen}>
              {this.renderLogo()}
              <CupBar
                party={this.state.party}
                isDarkMode={this.state.isDarkMode}
                onReset={this.resetScore}
              />
              <View style={style(this.state).gameWrapper}>
                <View style={style(this.state).board}>
                  {(this.state.cells) ? this.renderDeck(this.positions) : null}
                </View>
                <View style={style(this.state).infoWrapper}>
                  {this.renderScoreboard()}
                  {this.renderButtons()}
                  {(this.state.cells) ? this.renderResult() : null}
                  {(this.state.result) ? this.renderNextGame() : this.renderGameData()}
                  {this.renderAssassin()}
                </View>
              </View>
            </View>
          </ImageBackground>
        </SafeAreaView>
      </>
    )
  }
}

const style = (state = null) => {
  let orientation, role, isDarkMode
  if (state) {
    orientation = state.orientation
    role = state.role
    isDarkMode = state.isDarkMode
  }
  return ScaledSheet.create({
    screen: {
      paddingHorizontal: '5@s',
      paddingTop: (orientation === 'portrait') ? '5@s' : 0,
      flex: 1
    },
    safeArea: {
      flex: 1, 
      backgroundColor: 'black'
    },
    gameWrapper: {
      flexDirection: (orientation === 'portrait') ? 'column' : 'row',
      paddingTop: (orientation === 'portrait') ? 0 : '12@s',
      flex: 1
    },
    infoWrapper: {
      isolation: 'isolate', // keeps zIndex: -1 artwork above the background
      flex: 1
    },
    cardText: {
      fontSize: (orientation === 'portrait') ? '12@s' : '14@s',
      fontFamily: fonts.condensedMain,
      fontWeight: 'bold', 
      textTransform: 'uppercase',
      color: (role === 'spymaster' || isDarkMode) ? 'white' : 'black',
      paddingHorizontal: '3@s'
    },
    flippedText: {
      fontSize: (orientation === 'portrait') ? '12@s' : '14@s',
      fontFamily: fonts.condensedMain,
      fontWeight: (role === 'operative') ? 'bold' : null,
      textTransform: 'uppercase',
      color: 'white',
      textDecorationLine: (role === 'spymaster') ? 'line-through' : null,
      textDecorationStyle: 'solid',
      fontWeight: 'bold',
      paddingHorizontal: '3@s'
    },
    card: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.white,
      marginHorizontal: '2@s',
      marginVertical: '3@s',
      borderRadius: '5@s',
      overflow: 'hidden'
    },
    row: {
      flexDirection: 'row',
      flex: 1
    },
    board: {
      zIndex: 1,
      // A finished game needs more room below the board.
      flex: (orientation === 'portrait') ? (state && state.result ? 1.25 : 1.5) : 2.4, 
      justifyContent: 'space-evenly',
      paddingTop: (orientation === 'portrait') ? '10@s' : 0,
      paddingBottom: (orientation === 'portrait') ? '10@s' : '12@s',
      paddingRight: (orientation === 'portrait') ? 0 : '10@s',
      borderRightWidth: (orientation === 'portrait') ? 0 : 1,
      borderColor: (orientation === 'portrait') 
        ? null 
        : isDarkMode 
          ? colors.white 
          : colors.darkGray,
    },
    logoWrapper: { 
      height: (orientation === 'portrait') ? '50@s' : '40@s', 
      justifyContent: 'center',
      alignItems: 'center', 
      borderBottomWidth: 1, 
      borderBottomColor: isDarkMode 
        ? colors.white 
        : colors.darkGray,
      zIndex: 1
    },
    logo: { 
      width: '50%', 
      height: (orientation === 'portrait') ? '48@s' : '28@s', 
      justifyContent: 'center', 
      alignItems: 'center', 
      resizeMode: 'contain' 
    },
    cardImage: {
      width: (orientation === "portrait") ? '180%' : '200%',
      height: (orientation === "portrait") ? '180%' : '200%',
      resizeMode: 'contain',
      position: 'absolute',
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: 'transparent',
      opacity: 0.92
    },
    flippedSpymasterImage: {
      width: '180%',
      height: '180%',
      resizeMode: 'contain',
      position: 'absolute',
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: 'transparent',
      opacity: 0.6
    },
    scoreboard: {
      marginHorizontal: '2@s',
      flexDirection: 'row',
      flex: 1,
      maxHeight: '50@s',
      minHeight: 44,
      borderTopColor: isDarkMode 
        ? colors.white 
        : colors.darkGray,
      borderTopWidth: (orientation === 'portrait') ? 1 : null,
      paddingTop: (orientation === 'portrait') ? '12@s' : '2@s',
      marginLeft: (orientation === 'portrait') ? 0 : '12@s',
    },
    redBoard: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: '5@s',
      borderRadius: '5@s',
      backgroundColor: colors["red-agent"]
    },
    blueBoard: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: '5@s',
      borderRadius: '5@s', 
      backgroundColor: colors["blue-agent"]
    },
    scoreboardText: {
      color: 'white',
      fontWeight: 'bold',
      fontFamily: fonts.main,
      fontSize: '18@s'
    },
    timerWrapper: {
      flex: 0.5,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: colors.lightGray,
      borderRadius: '5@s'
    },
    buttonsWrapper: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      borderTopColor: isDarkMode 
        ? colors.white 
        : colors.darkGray,
      borderTopWidth: 1,
      marginTop: '12@s',
      marginLeft: (orientation === 'portrait') ? 0 : '9.5@s',
    },
    buttonContainer: {
      flex: 1,
      marginTop: '12@s',
      marginHorizontal: '2.5@s'
    },
    button: {
      borderRadius: '6@s',
      backgroundColor: isDarkMode
        ? colors.lightGray
        : colors.black
    },
    buttonTitle: {
      color: isDarkMode
        ? colors.darkGray
        : colors.white,
      fontFamily: fonts.main,
      fontSize: '12@s',
      fontFamily: fonts.main,
      fontWeight: 'bold',
      marginLeft: (orientation === 'portrait') ? '-6@s' : 0
    },
    dataWrapper: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      flexDirection: (orientation === 'portrait') ? 'row' : 'column',
      width: (orientation === 'portrait') ? '75%' : '92%',
      borderTopColor: isDarkMode 
        ? colors.white 
        : colors.darkGray,
      borderTopWidth: 1,
      marginTop: '12@s',
      marginLeft: (orientation === 'portrait') ? 0 : '12@s',
      marginRight: (orientation === 'portrait') ? 0 : '5@s',
      paddingTop: '8@s',
      paddingBottom: '8@s',
      overflow: 'visible'
    },
    idWrapper: {
      flex: 1,
      borderRightWidth: (orientation === "portrait") ? 1 : 0,
      borderColor: isDarkMode 
        ? colors.white 
        : colors.darkGray,
      paddingLeft: (orientation === "portrait") ? '2.5@s' : '8@s'
    },
    gameDataText: {
      fontFamily: fonts.condensedMain,
      fontSize: '17@s',
      fontWeight: 'bold',
      color: isDarkMode 
        ? colors.white 
        : colors.black
    },
    codeWrapper: {
      flex: 2,
      paddingLeft: (orientation === "portrait") ? '10@s' : '8@s',
      overflow: 'visible'
    },
    assassin: {
      height: (orientation === 'portrait') ? '160%' : '110%',
      opacity: 0.3,
      resizeMode: 'contain',
      position: 'absolute',
      zIndex: -1,
      bottom: -40,
      left: (orientation === 'portrait') ? 15 : -100
    },
    imageBackgroundFull: {
      width: '100%',
      height: '100%',
    },
    imageStyleFull: {
      resizeMode: 'cover',
    },
  })
}