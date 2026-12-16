/* eslint-disable import/extensions */
/* eslint-disable import/no-unresolved */
import { StyleSheet, Dimensions } from 'react-native';
import Code from '../../constants/ColorCodes';

const fontReg = 'Roboto';
const fontBold = 'RobotoBold';

const HORIZONTAL_PADDING = 16; // left + right padding on listContent
const CARD_GAP = 10; // spacing between cards horizontally and vertically

export const getCardMetrics = (screenWidth) => {
  const usableWidth = screenWidth - HORIZONTAL_PADDING * 2 - CARD_GAP * 2;
  // Floor to prevent sub-pixel rounding from pushing the 3rd card onto a new row
  const cardWidth = Math.floor(usableWidth / 2);
  const imageHeight = Math.round(cardWidth * 0.78);
  return { cardWidth, imageHeight, cardGap: CARD_GAP };
};

const { width: initialWidth } = Dimensions.get('window');
const { cardWidth: INITIAL_CARD_WIDTH, imageHeight: INITIAL_IMAGE_HEIGHT } =
  getCardMetrics(initialWidth);

export default StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  headerContainer: {
    flexDirection: 'row',
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    position: 'relative',
  },
  headerTitle: {
    fontSize: 24,
    fontFamily: fontBold,
    fontWeight: '700',
    color: '#1A1D1E',
  },
  // Logo dimensions
  logoImage: {
    width: 160,
    height: 75,
  },
  rightIconContainer: {
    position: 'absolute',
    right: 16,
    top: 18,
    padding: 4,
  },
  listContent: {
    paddingHorizontal: HORIZONTAL_PADDING,
    paddingBottom: 24,
  },
  columnWrapper: {
    justifyContent: 'flex-start',
    gap: CARD_GAP,
    marginBottom: CARD_GAP,
  },
  card: {
    width: INITIAL_CARD_WIDTH,
    backgroundColor: Code?.white || '#FFFFFF',
    borderRadius: 12,
    overflow: 'hidden',
    // iOS Shadow
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    // Android Elevation
    elevation: 3,
  },
  cardImage: {
    width: '100%',
    height: INITIAL_IMAGE_HEIGHT,
  },
  titleContainer: {
    minHeight: 42,
    paddingHorizontal: 6,
    paddingVertical: 8,
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 15,
    lineHeight: 15,
    fontFamily: fontReg,
    fontWeight: 'bold',
    color: '#2D3142',
    textAlign: 'center',
  },
});