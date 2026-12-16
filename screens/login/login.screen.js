import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  View,
  Image,
  KeyboardAvoidingView,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Platform,
  StyleSheet,
} from 'react-native';
import { StackActions } from '@react-navigation/native';
import { useSelector, useDispatch } from 'react-redux';
import Spinner from 'react-native-loading-spinner-overlay';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Code from '../../constants/ColorCodes';
import styles from '../general-styles/general-styles';
import { alertModel } from '../alert-component/alert-component.screen';
import subStyles from './login.styles';
import {
  loggedInDetails,
  selectUserLogin,
  selectDecodeLoginRespone,
} from '../../redux/login/login.selectors';
import {
  userLoginStart,
  addPersistDataStart,
  loginResponseResetStart,
} from '../../redux/login/login.action';

const USER_TYPES = ['Wholesaler', 'Retailer', 'Admin'];

const LoginScreen = ({ navigation }) => {
  const dispatch = useDispatch();
  const loginData = useSelector(loggedInDetails);
  const loginResponse = useSelector(selectUserLogin);
  const decodedResp = useSelector(selectDecodeLoginRespone);

  const [isLoading, setLoginSpinner] = useState(false);
  const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);
  const [loginCredentials, setUserCredentils] = useState({
    userType: '',
    phoneNumber: '',
    loginPassword: '',
    passwordIcon: 'eye-off',
    security: true,
    isShowCompanyModel: false,
  });

  const { userType, phoneNumber, loginPassword, passwordIcon, security } =
    loginCredentials;

  // 1. Only navigate to Home if already logged in (never replace 'Login' with 'Login')
  useEffect(() => {
    const isLoggedIn = Boolean(
      Array.isArray(loginData) &&
        loginData.length > 0 &&
        loginData[0]?.IsLoginDone
    );

    if (isLoggedIn) {
      navigation.dispatch(StackActions.replace('Home'));
    }
  }, [loginData, navigation]);

  // 2. Handle login API response
  useEffect(() => {
    if (loginResponse !== null) {
      if (loginResponse.statusCode === '01') {
        if (Array.isArray(decodedResp) && decodedResp.length > 1) {
          setUserCredentils((prev) => ({
            ...prev,
            isShowCompanyModel: true,
          }));
        } else if (Array.isArray(decodedResp) && decodedResp.length === 1) {
          loginNav(decodedResp[0]);
        }
      } else if (loginResponse.statusCode === '100') {
        alertModel('Invalid Phone Number/Password');
      }
      setLoginSpinner(false);
      dispatch(loginResponseResetStart());
    }
  }, [loginResponse, decodedResp, dispatch]);

  // 3. Clone object instead of mutating Redux state; let the loginData effect handle navigation
  const loginNav = (loginResp) => {
    const updatedResp = { ...loginResp, IsLoginDone: true };
    dispatch(addPersistDataStart([updatedResp]));
  };

  const onSelectUserType = (selectedRole) => {
    setUserCredentils((prev) => ({
      ...prev,
      userType: selectedRole,
    }));
    setIsRoleDropdownOpen(false);
  };

  const onUserLogin = () => {
    if (phoneNumber.trim() === '') {
      alertModel('Enter the Phone Number');
    } else if (phoneNumber.length < 10) {
      alertModel('Please, check the Phone Number');
    } else if (loginPassword === '') {
      alertModel('Enter the password');
    } else if (userType == '') {
      alertModel('Please select Wholesaler, Retailer');
    } else {
      setLoginSpinner(true);
      dispatch(userLoginStart(loginCredentials));
    }
  };

  const onEyePress = () => {
    setUserCredentils((prev) => ({
      ...prev,
      security: !prev.security,
      passwordIcon: prev.security ? 'eye' : 'eye-off',
    }));
  };

  return (
    <SafeAreaView style={styles.mainContainer}>
      <KeyboardAvoidingView
        style={styles.mainContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scrollFlex}>
          <View style={subStyles.loginMainConatiner}>
            <View style={subStyles.imageConatiner}>
              <Image
                style={subStyles.logoImage}
                source={require('../../assets/images/S_loginlogo.png')}
              />
            </View>

            <View style={subStyles.textInputConatiner}>
              {/* Phone Number Input */}
              <View style={[subStyles.textInputMainContainer, subStyles.bottomMargin]}>
                <Ionicons
                  style={subStyles.iconPadding}
                  size={40}
                  name="person-circle"
                  color={Code.primary}
                />

                <View style={subStyles.otpBoxesWrapper}>
                  {/* 10 visual underscore slots */}
                  <View style={subStyles.slotsRow} pointerEvents="none">
                    {Array.from({ length: 10 }).map((_, index) => {
                      const digit = phoneNumber?.[index] || '';
                      const isActive = index === phoneNumber?.length;

                      return (
                        <View
                          key={index}
                          style={[
                            subStyles.underscoreSlot,
                            digit ? subStyles.filledSlot : null,
                            isActive ? subStyles.activeSlot : null,
                          ]}
                        >
                          <Text style={subStyles.digitText}>{digit}</Text>
                        </View>
                      );
                    })}
                  </View>

                  {/* Actual input handling numeric entry, paste, and focus */}
                  <TextInput
                    style={subStyles.hiddenOverlayInput}
                    maxLength={10}
                    keyboardType="number-pad"
                    value={phoneNumber}
                    onChangeText={(value) => {
                      const numericOnly = value.replace(/[^0-9]/g, '');
                      setUserCredentils((prev) => ({
                        ...prev,
                        phoneNumber: numericOnly,
                      }));
                    }}
                  />
                </View>
              </View>

              {/* Password Input */}
              <View style={subStyles.textInputMainContainer}>
                <MaterialCommunityIcons
                  style={subStyles.iconPadding}
                  size={38}
                  name="lock"
                  color={Code.primary}
                />

                <View style={subStyles.otpBoxesWrapper}>
                  {/* 6 visual underscore slots */}
                  <View style={subStyles.slotsRow} pointerEvents="none">
                    {Array.from({ length: 6 }).map((_, index) => {
                      const char = loginPassword?.[index] || '';
                      const displayChar = char ? (security ? '•' : char) : '';
                      const isActive = index === loginPassword?.length;

                      return (
                        <View
                          key={index}
                          style={[
                            subStyles.underscoreSlot,
                            char ? subStyles.filledSlot : null,
                            isActive ? subStyles.activeSlot : null,
                          ]}
                        >
                          <Text style={subStyles.digitText}>{displayChar}</Text>
                        </View>
                      );
                    })}
                  </View>

                  {/* Actual input handling numeric entry, paste, and focus */}
                  <TextInput
                    style={subStyles.hiddenOverlayInput}
                    secureTextEntry={security}
                    maxLength={6}
                    keyboardType="number-pad"
                    value={loginPassword}
                    onChangeText={(value) => {
                      const numericOnly = value.replace(/[^0-9]/g, '');
                      setUserCredentils((prev) => ({
                        ...prev,
                        loginPassword: numericOnly,
                      }));
                    }}
                  />
                </View>

                <Ionicons
                  style={subStyles.iconPadding}
                  size={30}
                  name={passwordIcon}
                  color={Code.primary}
                  onPress={onEyePress}
                />
              </View>

              {/* User Type Dropdown directly after Password TextInput */}
              <View style={dropdownStyles.wrapper}>
                <TouchableOpacity
                  style={dropdownStyles.selector}
                  activeOpacity={0.75}
                  onPress={() => setIsRoleDropdownOpen((prev) => !prev)}
                >
                  <View style={dropdownStyles.selectorLeft}>
                    <MaterialCommunityIcons
                      size={26}
                      name="account-tie"
                      color={Code.primary}
                      style={dropdownStyles.leftIcon}
                    />
                    <Text
                      style={[
                        dropdownStyles.selectorText,
                        !userType && dropdownStyles.placeholderText,
                      ]}
                    >
                      {userType || 'Select User Type'}
                    </Text>
                  </View>
                  <Ionicons
                    name={isRoleDropdownOpen ? 'chevron-up' : 'chevron-down'}
                    size={22}
                    color={Code.primary}
                  />
                </TouchableOpacity>

                {isRoleDropdownOpen && (
                  <View style={dropdownStyles.listContainer}>
                    {USER_TYPES.map((role, idx) => {
                      const isSelected = userType === role;
                      const isLast = idx === USER_TYPES.length - 1;

                      return (
                        <TouchableOpacity
                          key={role}
                          style={[
                            dropdownStyles.optionItem,
                            isSelected && dropdownStyles.selectedOptionItem,
                            isLast && dropdownStyles.lastOptionItem,
                          ]}
                          onPress={() => onSelectUserType(role)}
                        >
                          <Text
                            style={[
                              dropdownStyles.optionText,
                              isSelected && dropdownStyles.selectedOptionText,
                            ]}
                          >
                            {role}
                          </Text>
                          {isSelected && (
                            <Ionicons
                              name="checkmark"
                              size={20}
                              color={Code.primary}
                            />
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
              </View>
            </View>

            <View style={subStyles.bottomContainer}>
              <TouchableOpacity
                style={styles.buttonContainer}
                onPress={onUserLogin}
              >
                <Text style={styles.btnText}>Submit</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Spinner
        visible={isLoading}
        textContent="Loading..."
        textStyle={styles.loadingText}
        color={Code.primary_medium}
        animation="slide"
      />
    </SafeAreaView>
  );
};

const dropdownStyles = StyleSheet.create({
  wrapper: {
    marginTop: 14,
    width: '100%',
  },
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Code.primary,
    backgroundColor: '#FFFFFF',
  },
  selectorLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  leftIcon: {
    marginRight: 10,
  },
  selectorText: {
    fontSize: 16,
    color: Code.primary,
    fontWeight: '500',
  },
  placeholderText: {
    color: '#888888',
    fontWeight: '400',
  },
  listContainer: {
    marginTop: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Code.primary,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  lastOptionItem: {
    borderBottomWidth: 0,
  },
  selectedOptionItem: {
    backgroundColor: 'rgba(0, 0, 0, 0.04)',
  },
  optionText: {
    fontSize: 15,
    color: '#222222',
  },
  selectedOptionText: {
    color: Code.primary,
    fontWeight: '600',
  },
});

export default LoginScreen;