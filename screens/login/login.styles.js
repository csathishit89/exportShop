/* eslint-disable import/extensions */
/* eslint-disable import/no-unresolved */
import { StyleSheet } from 'react-native';
import Code from '../../constants/ColorCodes';

const fontReg = 'Roboto';
const fontBold = 'RobotoBold';
export default StyleSheet.create({

  loginMainConatiner: {
    flex: 1,
    flexDirection: 'column',
  },

  imageConatiner: {
    flex: 0.8,
    justifyContent: 'center',
    alignItems: 'center',
  },

  logoImage: {
    width: 200,
    height: 200,
    resizeMode: 'contain',
  },

  logoText: {
    fontSize: 28,
    fontFamily: fontBold,
    color: Code.primary,
  },

  textInputConatiner: {
    flex: 0.3,
    padding: 15,
  },

  textInputMainContainer: {
    flexDirection: 'row',
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Code.white,
    shadowColor: Code.black,
    shadowOffset: { width: 1, height: 1 },
    shadowOpacity: 0.4,
    shadowRadius: 3,
    elevation: 5,
    height: 55,
  },

  bottomMargin: {
    marginBottom: 25,
  },

  iconPadding: {
    padding: 5,
  },

  cutomeInputText: {
    flex: 1,
    paddingTop: 10,
    paddingRight: 10,
    paddingBottom: 10,
    paddingLeft: 0,
    marginRight: 15,
    backgroundColor: Code.white,
    color: Code.primary,
    fontSize: 16,
    fontFamily: fontReg,
  },

  textInputStyle: {
    backgroundColor: Code.white,
    marginBottom: 20,
  },

  inputTextStyle: {
    fontSize: 18,
    backgroundColor: 'transparent',
  },

  bottomContainer: {
    // flex: 0.3,
    flexDirection: 'column',
    justifyContent: 'flex-end',
    padding: 15,
  },

  forgotPassword: {
    fontSize: 14,
    fontFamily: fontReg,
    marginTop: 10,
    textAlign: 'center',
  },

  modalStyleContainer: {
    backgroundColor: '#fff',
    justifyContent: 'center',
    borderRadius: 25,
  },

  pendingDueHeadText: {
    fontSize: 18,
    fontFamily: fontBold,
    textAlign: 'center',
    padding: 10,
  },

  repaymentType: {
    flexDirection: 'column',
    justifyContent: 'space-evenly',
    alignItems: 'center',
    margin: 5,
  },

  optionBtnContainer: {
    backgroundColor: Code.primary,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 10,
    borderRadius: 5,
    marginBottom: 20,
    marginTop: 20,
    width: '90%'
  },


  otpBoxesWrapper: {
    flex: 1,
    justifyContent: "center",
    position: "relative",
  },
  slotsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  underscoreSlot: {
    flex: 1,
    marginHorizontal: 3,
    height: 40,
    borderBottomWidth: 2,
    borderBottomColor: Code.primary,
    justifyContent: "center",
    alignItems: "center",
    right: 7
  },
  filledSlot: {
    borderBottomColor: Code.primary,
  },
  activeSlot: {
    borderBottomColor: Code.primary,
  },
  digitText: {
    fontSize: 18,
    fontWeight: "600",
    color: Code.primary,
  },
  hiddenOverlayInput: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0,
    fontSize: 15,
  },
});
