// The four react-native-elements 1.x components the app uses, with the same
// props and default styling. That library no longer runs on current React Native.
import React from 'react'
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native'
import AntDesign from '@expo/vector-icons/AntDesign'
import Entypo from '@expo/vector-icons/Entypo'
import Ionicons from '@expo/vector-icons/Ionicons'
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons'

const families = {
  antdesign: AntDesign,
  entypo: Entypo,
  ionicon: Ionicons,
  'material-community': MaterialCommunityIcons
}

export const Icon = ({ type, name, size = 24, color, containerStyle, ...style }) => {
  const Family = families[type]
  return (
    <View style={containerStyle}>
      <Family name={name} size={size} color={color || 'black'} style={style} />
    </View>
  )
}

export const Button = ({ title, onPress, icon, type, containerStyle, buttonStyle, titleStyle, iconContainerStyle }) => (
  <View style={[type === 'solid' && styles.raised, containerStyle]}>
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.3}
      accessibilityRole='button'
      accessibilityLabel={title || icon?.name}
      style={[styles.button, buttonStyle]}>
      {icon && <Icon {...icon} containerStyle={[styles.buttonIcon, iconContainerStyle]} />}
      {title ? <Text numberOfLines={1} style={[styles.buttonTitle, titleStyle]}>{title}</Text> : null}
    </TouchableOpacity>
  </View>
)

export const Input = ({ ref, leftIcon, inputContainerStyle, inputStyle, leftIconContainerStyle, ...props }) => (
  <View style={styles.inputWrapper}>
    <View style={[styles.inputContainer, inputContainerStyle]}>
      <View style={[styles.inputIcon, leftIconContainerStyle]}>
        <Icon {...leftIcon} />
      </View>
      <TextInput ref={ref} {...props} style={[styles.input, inputStyle]} />
    </View>
  </View>
)

export const CheckBox = ({ title, checked, checkedIcon, uncheckedIcon, iconType, size, checkedColor, textStyle, containerStyle, onPress }) => (
  <TouchableOpacity
    onPress={onPress}
    accessibilityRole='radio'
    accessibilityLabel={title}
    accessibilityState={{ checked }}
    style={[styles.checkbox, containerStyle]}
  >
    <Icon
      type={iconType}
      name={checked ? checkedIcon : uncheckedIcon}
      size={size}
      color={checked ? checkedColor : '#bfbfbf'}
    />
    <Text style={[styles.checkboxText, textStyle]}>{title}</Text>
  </TouchableOpacity>
)

const styles = StyleSheet.create({
  raised: {
    borderRadius: 6,
    shadowColor: 'rgba(0,0,0, .4)',
    shadowOffset: { height: 1, width: 1 },
    shadowOpacity: 1,
    shadowRadius: 1
  },
  button: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 8
  },
  buttonIcon: { marginHorizontal: 5 },
  buttonTitle: { fontSize: 18, textAlign: 'center', paddingVertical: 1 },
  inputWrapper: { width: '100%', paddingHorizontal: 10 },
  inputContainer: { flexDirection: 'row', borderBottomWidth: 1, alignItems: 'center' },
  inputIcon: { height: 40, justifyContent: 'center', alignItems: 'center', marginLeft: 15 },
  input: { alignSelf: 'center', color: 'black', fontSize: 18, flex: 1, minHeight: 40 },
  checkbox: { flexDirection: 'row', alignItems: 'center', margin: 5, marginHorizontal: 10 },
  checkboxText: { marginHorizontal: 10, fontWeight: 'bold' }
})
