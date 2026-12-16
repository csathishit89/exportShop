import React, { useEffect, useRef } from 'react';
import { SafeAreaView, Image } from 'react-native';
import { useSelector } from 'react-redux';
import { StackActions } from '@react-navigation/native';
import stylesSplash from './splash-page.styles';
import { loggedInDetails } from '../../redux/login/login.selectors';

const SplashPageScreen = ({ navigation }) => {
  const loginData = useSelector(loggedInDetails);
  // Check redux-persist rehydration status (defaults to true if not using redux-persist)
  const isRehydrated = useSelector((state) => state._persist?.rehydrated ?? true);
  const hasNavigated = useRef(false);

  useEffect(() => {
    if (!isRehydrated || hasNavigated.current) return;

    const isLoggedIn = Boolean(
      Array.isArray(loginData) &&
        loginData.length > 0 &&
        loginData[0]?.IsLoginDone
    );

    hasNavigated.current = true;
    navigation.dispatch(StackActions.replace(isLoggedIn ? 'Home' : 'Login'));
  }, [loginData, isRehydrated, navigation]);

  return (
    <SafeAreaView style={stylesSplash.mainContainer}>
      <Image
        style={stylesSplash.splashImageStyle}
        source={require('../../assets/images/homeIcon.png')}
      />
    </SafeAreaView>
  );
};

export default SplashPageScreen;