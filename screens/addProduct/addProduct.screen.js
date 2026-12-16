import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  Image,
  TouchableOpacity,
  ScrollView,
  Alert,
  Switch,
} from 'react-native';

import FontAwesome from 'react-native-vector-icons/FontAwesome';
import Spinner from 'react-native-loading-spinner-overlay';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Picker } from '@react-native-picker/picker';
import * as ImagePicker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { useSelector, useDispatch } from 'react-redux';
import Code from '../../constants/ColorCodes';
import styles from './addProduct.styles';
import { API_URL } from '../../redux/const';
import {
  getCategoryDataRespReset,
  getCategoryDataStart,
} from '../../redux/category/category.action';

import {
  selectCategoryResponse,
  selectCategoryResponseData,
} from '../../redux/category/category.selectors';

import {
  addProductRespReset,
  addProductStart,
} from '../../redux/product/product.action';

import {
  selectAddProductResponse,
  selectAddProductData,
} from '../../redux/product/product.selectors';

import { loggedInDetails } from '../../redux/login/login.selectors';

const BORDER_COLOR = '#DEE2E6';
const LABEL_COLOR = '#495057';
const MUTED_COLOR = '#ADB5BD';

const QUANTITY_TYPES = [
  'P',
  'L',
  'ML',
  'KG',
  'G',
  'S',
  'M',
  'XL',
  'XXL',
  'XXXL',
  'Inch',
  'Feet',
];

export default function AddProductScreen({ navigation, route }) {
  const dispatch = useDispatch();
  const loginData = useSelector(loggedInDetails);
  const userRecord = loginData && loginData.length > 0 ? loginData[0] : {};
  const categoryResp = useSelector(selectCategoryResponse);
  const categoryResponseData = useSelector(selectCategoryResponseData);
  const addProductResponse = useSelector(selectAddProductResponse);
  const addProductData = useSelector(selectAddProductData);
  const getGeneralShopID = userRecord.GeneralShopID;
  const getShopID = userRecord.ShopID;
  const getDatabaseName = userRecord.DatabaseName;
  
  const [productName, setProductName] = useState('');
  const [productCode, setProductCode] = useState('');
  const [categoryID, setCategoryID] = useState('');
  const [productImage, setProductImage] = useState(null);
  const [productImageUrl, setProductImageUrl] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(false);

  // Price and quantity fields
  const [quantity, setQuantity] = useState('1');
  const [quantityType, setQuantityType] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [isWholesaler, setIsWholesaler] = useState(false);
  const [minimumQuantity, setMinmumQuantity] = useState('');
  const [wholesalePrice, setWholesalePrice] = useState('');
  const [wholesaleProfitPrice, setWholesaleProfitPrice] = useState('');
  const [mrpPrice, setMrpPrice] = useState('');
  const [profitPrice, setProfitPrice] = useState('');
  const [isLoading, setLoginSpinner] = useState(false);
  const [effectiveDate, setEffectiveDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Select product image
  const handleImagePicker = async () => {
    if (productName == '' || productName == null) {
      Alert.alert('Required', 'Please Enter Product Name');
      return;
    } else {
      try {
        setProductImage(null);
        setProductImageUrl(null);
        setLoginSpinner(true);
        const permission =
          await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (!permission.granted) {
          setLoginSpinner(false);
          Alert.alert(
            'Permission Required',
            'Please allow gallery access to select a product image.'
          );
          return;
        }

        const result = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          aspect: [4, 3],
          quality: 0.5,
        });

        if (!result.canceled && result.assets?.length > 0) {
          const { uri } = result.assets[0];

          const manipResult = await manipulateAsync(
            uri,
            [{ rotate: 0 }],
            { compress: 0.6, format: SaveFormat.PNG }
          );

          const safeName = (productName || 'product')
            .trim()
            .replace(/\s+/g, '_')
            .replace(/[^a-zA-Z0-9_-]/g, '');

          const fileName = `${safeName}.png`;

          setLoginSpinner(true);
          const formData = new FormData();
          formData.append('image', {
            uri: manipResult.uri,
            name: fileName,
            type: 'image/png',
          });
          formData.append('databaseName', String(userRecord.DatabaseName));
          formData.append('shopID', String(getGeneralShopID));

          const response = await fetch(`${API_URL}common/uploadImage.php`, {
            method: 'POST',
            body: formData,
          });

          const rawText = await response.text();

          if (!response.ok) {
            setLoginSpinner(false);
            return 'Image Upload Failed';
          }

          const responseJson = JSON.parse(rawText);
          if (responseJson.status === 'Success') {
            setLoginSpinner(false);
            setProductImage(manipResult);
            setProductImageUrl(responseJson.file_url);
            return responseJson.response;
          }

          return 'Image Upload Failed';
        }
      } catch (error) {
        setLoginSpinner(false);
        Alert.alert('Error', 'Unable to select image.');
      }
    }
  };

  useEffect(() => {
    const getDashData = {
      shopID: getShopID,
      databaseName: getDatabaseName,
    };
    dispatch(getCategoryDataStart(getDashData));
  }, []);

  useEffect(() => {
    if (categoryResponseData) {
      let categoryList = [];

      if (Array.isArray(categoryResponseData)) {
        categoryList = categoryResponseData;
      } else if (Array.isArray(categoryResponseData.data)) {
        categoryList = categoryResponseData.data;
      }

      setCategories(categoryList);
      setLoadingCategories(false);
    }
  }, [categoryResponseData]);

  useEffect(() => {
    if (categoryResp !== null) {
      dispatch(getCategoryDataRespReset());
    }
  }, [categoryResp]);

  useEffect(() => {
    if (addProductResponse !== null) {
      setLoginSpinner(false);
      if (addProductResponse.statusCode == '01') {
        dispatch(addProductRespReset());
        navigation.navigate('ProfileMain');
        Alert.alert('Success', 'Product added successfully!');
      } else {
        Alert.alert('Failed', 'Failed to add product!');
      }
    }
  }, [addProductResponse]);

  const updatePrice = (value, setter) => {
    setter(value.replace(/[^0-9.]/g, ''));
  };

  const handleDateChange = (event, selectedDate) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setEffectiveDate(selectedDate);
    }
  };

  const calculateProfit = (sellingPriceStr, purchasePriceStr) => {
    if (sellingPriceStr === '' || purchasePriceStr === '') {
      setProfitPrice('');
      return;
    }

    const sellingNum = parseFloat(sellingPriceStr);
    const purchaseNum = parseFloat(purchasePriceStr);

    if (!Number.isNaN(sellingNum) && !Number.isNaN(purchaseNum)) {
      const profit = Math.round((sellingNum - purchaseNum) * 100) / 100;
      setProfitPrice(String(profit));
    }
  };

  const calculateWholesaleProfit = (sellingPriceStr, purchasePriceStr) => {
    if (sellingPriceStr === '' || purchasePriceStr === '') {
      setWholesaleProfitPrice('');
      return;
    }

    const sellingNum = parseFloat(sellingPriceStr);
    const purchaseNum = parseFloat(purchasePriceStr);

    if (!Number.isNaN(sellingNum) && !Number.isNaN(purchaseNum)) {
      const profit = Math.round((sellingNum - purchaseNum) * 100) / 100;
      setWholesaleProfitPrice(String(profit));
    }
  };

  const handleWholesalerToggle = (value) => {
    setIsWholesaler(value);
    if (value) {
      setMrpPrice('');
      calculateWholesaleProfit(wholesalePrice, purchasePrice);
    } else {
      setWholesalePrice('');
      calculateProfit(mrpPrice, purchasePrice);
    }
  };

  const handleMinimumQuantityChange = (value) => {
    setMinmumQuantity(value);
  };

  const handleWholesalePriceChange = (value) => {
    const sanitizedWsp = value.replace(/[^0-9.]/g, '');
    setWholesalePrice(sanitizedWsp);
    calculateWholesaleProfit(sanitizedWsp, purchasePrice);
  };

  const handleMrpPriceChange = (value) => {
    const sanitizedMrp = value.replace(/[^0-9.]/g, '');
    setMrpPrice(sanitizedMrp);
    calculateProfit(sanitizedMrp, purchasePrice);
  };

  const handlePurchasePriceChange = (value) => {
    const sanitizedPurchase = value.replace(/[^0-9.]/g, '');
    setPurchasePrice(sanitizedPurchase);
    calculateProfit(mrpPrice, sanitizedPurchase);
    calculateWholesaleProfit(wholesalePrice, sanitizedPurchase);
  };

  // Reusable input field
  const renderInput = (
    label,
    value,
    onChangeText,
    placeholder,
    keyboardType = 'default',
    editable = true
  ) => (
    <View style={styles.fieldContainer}>
      <Text style={styles.inputLabel}>{label}</Text>

      <TextInput
        style={styles.inputField}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={MUTED_COLOR}
        keyboardType={keyboardType}
        editable={editable}
      />
    </View>
  );

  // Save product
  const handleSaveProduct = () => {
    if (!categoryID) {
      Alert.alert('Required', 'Please select a category.');
      return;
    }

    if (!productName.trim()) {
      Alert.alert('Required', 'Please enter product name.');
      return;
    }

    if (!quantity.trim() || Number(quantity) <= 0) {
      Alert.alert('Invalid Quantity', 'Enter a valid quantity.');
      return;
    }

    if (!quantityType) {
      Alert.alert('Required', 'Please select quantity type.');
      return;
    }

    if (isWholesaler == 1) {
      if (minimumQuantity == ''){
        Alert.alert('Required', 'Please enter the minimum quantity');
        return;
      }
    }

    const activeSellingPrice = isWholesaler ? wholesalePrice : mrpPrice;

    if (
      !activeSellingPrice.trim() ||
      !purchasePrice.trim() ||
      !profitPrice.trim()
    ) {
      Alert.alert('Required', 'Please enter all price details.');
      return;
    }

    const productPayload = {
      productName: productName.trim(),
      productCode: productCode.trim(),
      categoryID: categoryID,
      productImage: productImageUrl,
      shopID: Number(getShopID),
      quantity: Number(quantity),
      quantityType: quantityType,
      purchasePrice: Number(purchasePrice),
      isWholesaler: isWholesaler ? 1 : 0,
      getMinimumQuantity: minimumQuantity,
      wholesalePrice: isWholesaler ? Number(wholesalePrice) : 0,
      wholesaleProfitPrice: isWholesaler ? Number(wholesaleProfitPrice) : 0,
      mrpPrice: Number(mrpPrice),
      profitPrice: Number(profitPrice),
      effectiveDateTime: effectiveDate.toISOString().split('T')[0],
      isActive: 1,
      databaseName: userRecord.DatabaseName,
    };
    console.log(productPayload);
    setLoginSpinner(true);
    dispatch(addProductStart(productPayload));
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Product Information */}
        <Text style={styles.sectionTitle}>
          Product Information
        </Text>

        <View style={styles.card}>
          <View style={styles.fieldContainer}>
            <Text style={styles.inputLabel}>Category</Text>

            <View style={styles.dropdownContainer}>
              <Picker
                selectedValue={categoryID}
                onValueChange={(value) => setCategoryID(value)}
                enabled={!loadingCategories}
                style={styles.dropdown}
                mode="dropdown"
              >
                <Picker.Item
                  label={
                    loadingCategories
                      ? 'Loading categories...'
                      : categories.length === 0
                      ? 'No categories available'
                      : 'Select Category'
                  }
                  value=""
                />

                {categories.map((item) => (
                  <Picker.Item
                    key={item.CategoryID}
                    label={item.CategoryName}
                    value={item.CategoryID}
                  />
                ))}
              </Picker>
            </View>
          </View>

          {renderInput(
            'Product Name',
            productName,
            setProductName,
            'Enter product name'
          )}

          {renderInput(
            'Product Code',
            productCode,
            setProductCode,
            'Enter product code'
          )}

          {renderInput(
            'Quantity',
            quantity,
            (value) => updatePrice(value, setQuantity),
            'Enter quantity',
            'decimal-pad'
          )}

          <View style={styles.fieldContainer}>
            <Text style={styles.inputLabel}>Quantity Type</Text>

            <View style={styles.dropdownContainer}>
              <Picker
                selectedValue={quantityType}
                onValueChange={(value) => setQuantityType(value)}
                style={styles.dropdown}
                mode="dropdown"
              >
                <Picker.Item label="Select Quantity Type" value="" />

                {QUANTITY_TYPES.map((unit) => (
                  <Picker.Item key={unit} label={unit} value={unit} />
                ))}
              </Picker>
            </View>
          </View>

          {renderInput(
            'Purchase Price',
            purchasePrice,
            handlePurchasePriceChange,
            'Enter purchase price',
            'decimal-pad'
          )}

          <View
            style={[
              styles.fieldContainer,
              {
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              },
            ]}
          >
            <Text style={styles.inputLabel}>Is Wholesaler ?</Text>
            <Switch
              value={isWholesaler}
              onValueChange={handleWholesalerToggle}
              trackColor={{ false: BORDER_COLOR, true: Code.primary || '#1C7ED6' }}
              thumbColor="#FFFFFF"
            />
          </View>

          {isWholesaler
            ? renderInput(
                'Minimum Quantity',
                minimumQuantity,
                handleMinimumQuantityChange,
                'Enter Minimum Quantity',
                'decimal-pad'
              )
            : null
          }

          {isWholesaler
            ? renderInput(
                'Wholesale Price',
                wholesalePrice,
                handleWholesalePriceChange,
                'Enter Wholesale price',
                'decimal-pad'
              )
            : null}

          {isWholesaler
            ? renderInput(
                'Wholesale Profit Price',
                wholesaleProfitPrice,
                (value) => updatePrice(value, setWholesaleProfitPrice),
                'Enter Wholesale profit price',
                'decimal-pad',
                false
              )
            : null}

          {renderInput(
                'MRP Price',
                mrpPrice,
                handleMrpPriceChange,
                'Enter MRP price',
                'decimal-pad'
          )}

          {renderInput(
            'Profit Price',
            profitPrice,
            (value) => updatePrice(value, setProfitPrice),
            'Enter profit price',
            'decimal-pad',
            false
          )}

          <View style={styles.fieldContainer}>
            <Text style={styles.inputLabel}>
              Effective Date
            </Text>

            <TouchableOpacity
              style={styles.dateButton}
              onPress={() => setShowDatePicker(true)}
            >
              <Text style={styles.dateText}>
                {effectiveDate.toLocaleDateString('en-GB')}
              </Text>

              <FontAwesome
                name="calendar"
                size={18}
                color={Code.primary || '#1C7ED6'}
              />
            </TouchableOpacity>
          </View>

          {showDatePicker && (
            <DateTimePicker
              value={effectiveDate}
              mode="date"
              display="default"
              onChange={handleDateChange}
            />
          )}
        </View>

        {/* Product Image Upload - Top Centre */}
        <View style={imageStyles.container}>
          <TouchableOpacity
            style={imageStyles.imageBox}
            activeOpacity={0.8}
            onPress={handleImagePicker}
          >
            {productImage?.uri ? (
              <Image
                source={{ uri: productImage.uri }}
                style={imageStyles.preview}
                resizeMode="cover"
              />
            ) : (
              <View style={imageStyles.placeholder}>
                <FontAwesome
                  name="camera"
                  size={32}
                  color="#ADB5BD"
                />
                <Text style={imageStyles.placeholderText}>
                  Add Product Image
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Floating Add Product Button */}
      <TouchableOpacity
        style={styles.floatingSaveButton}
        activeOpacity={0.85}
        onPress={handleSaveProduct}
      >
        <FontAwesome name="save" size={16} color="#FFFFFF" />
      </TouchableOpacity>

      <Spinner
        visible={isLoading}
        textContent="Loading..."
        textStyle={styles.loadingText}
        color={Code.primary_medium}
        animation="slide"
      />
    </SafeAreaView>
  );
}

const imageStyles = {
  container: {
    alignItems: 'center',
    marginBottom: 24,
  },
  imageBox: {
    width: 130,
    height: 130,
    borderRadius: 12,
    backgroundColor: '#F1F3F5',
    borderWidth: 1,
    borderColor: '#DEE2E6',
    borderStyle: 'dashed',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  preview: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    color: '#6C757D',
    fontSize: 12,
    marginTop: 8,
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1C7ED6',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 12,
  },
  uploadText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 8,
  },
};
