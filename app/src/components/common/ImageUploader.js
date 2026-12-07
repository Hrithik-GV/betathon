import * as ImagePicker from 'expo-image-picker';
import { Camera, Image as ImageIcon, RefreshCw, Trash2 } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, FONTS, SPACING } from '../../theme/tokens';
import {
  formatFileSize,
  resolveAssetFilename,
  validateImageFileSync,
} from '../../utils/imageValidation';

/**
 * Native Expo ImagePicker uploader supporting Camera capture and Photo Library selection,
 * permission-denied graceful messaging, format/size/resolution validation, and preview.
 */
export function ImageUploader({
  label = 'Meal Photograph',
  helperText = 'Accepted formats: JPEG, PNG, WebP (up to 10 MB).',
  file,
  disabled = false,
  onFileChange,
  onValidationError,
}) {
  const [busyMode, setBusyMode] = useState(null); // null | 'camera' | 'library'
  const [localError, setLocalError] = useState(null);

  const emitError = useCallback(
    (msg) => {
      setLocalError(msg);
      onValidationError?.(msg);
    },
    [onValidationError]
  );

  const processPickedAsset = useCallback(
    (asset) => {
      if (!asset) return;
      const check = validateImageFileSync(asset);
      if (!check.valid) {
        onFileChange(null);
        emitError(check.error);
        return;
      }
      setLocalError(null);
      onValidationError?.(null);
      onFileChange(asset);
    },
    [emitError, onFileChange, onValidationError]
  );

  const handleOpenCamera = async () => {
    if (disabled || busyMode) return;
    setLocalError(null);
    setBusyMode('camera');
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (perm.status !== 'granted') {
        emitError(
          'Camera permission was denied. Enable Camera access in device Settings or upload a photo from your library.'
        );
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.9,
        allowsEditing: false,
      });
      if (!result.canceled && result.assets?.[0]) {
        processPickedAsset(result.assets[0]);
      }
    } catch {
      emitError('Unable to launch camera on this device. Try selecting an image from gallery instead.');
    } finally {
      setBusyMode(null);
    }
  };

  const handlePickLibrary = async () => {
    if (disabled || busyMode) return;
    setLocalError(null);
    setBusyMode('library');
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (perm.status !== 'granted') {
        emitError(
          'Photo library permission was denied. Enable Photos/Media access in Settings to upload images.'
        );
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.9,
        allowsEditing: false,
      });
      if (!result.canceled && result.assets?.[0]) {
        processPickedAsset(result.assets[0]);
      }
    } catch {
      emitError('Unable to open photo library. Please try again.');
    } finally {
      setBusyMode(null);
    }
  };

  const handleRemove = () => {
    setLocalError(null);
    onValidationError?.(null);
    onFileChange(null);
  };

  const fileSize = file?.fileSize ?? file?.size;

  return (
    <View style={styles.container}>
      <View style={styles.topMetaRow}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.limitTag}>JPEG · PNG · WebP · MAX 10 MB</Text>
      </View>

      {!file?.uri ? (
        <View style={styles.dropBox}>
          <Text style={styles.helperText}>{helperText}</Text>
          <View style={styles.btnRow}>
            <Pressable
              disabled={disabled || Boolean(busyMode)}
              onPress={handleOpenCamera}
              style={({ pressed }) => [
                styles.primaryPickerBtn,
                pressed && styles.pickerBtnPressed,
                (disabled || Boolean(busyMode)) && styles.disabled,
              ]}
            >
              <Camera size={14} color={COLORS.ivory} />
              <Text style={styles.primaryPickerText}>
                {busyMode === 'camera' ? 'Opening Camera…' : 'Capture Photo'}
              </Text>
            </Pressable>

            <Pressable
              disabled={disabled || Boolean(busyMode)}
              onPress={handlePickLibrary}
              style={({ pressed }) => [
                styles.secondaryPickerBtn,
                pressed && styles.secondaryPressed,
                (disabled || Boolean(busyMode)) && styles.disabled,
              ]}
            >
              <ImageIcon size={14} color={COLORS.ink} />
              <Text style={styles.secondaryPickerText}>
                {busyMode === 'library' ? 'Opening Gallery…' : 'Choose from Gallery'}
              </Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={styles.previewCard}>
          <Image
            source={{ uri: file.uri }}
            style={styles.previewImg}
            resizeMode="cover"
          />
          <View style={styles.previewMetaRow}>
            <View style={styles.previewMetaTextWrap}>
              <Text numberOfLines={1} style={styles.fileName}>
                {resolveAssetFilename(file)}
              </Text>
              <Text style={styles.fileMeta}>
                {typeof fileSize === 'number' ? formatFileSize(fileSize) : 'Ready'}
                {file.width && file.height ? ` · ${file.width}×${file.height}px` : ''}
              </Text>
            </View>

            <View style={styles.previewActions}>
              <Pressable
                disabled={disabled}
                onPress={handlePickLibrary}
                style={styles.iconActionBtn}
              >
                <RefreshCw size={12} color={COLORS.ink} />
                <Text style={styles.iconActionText}>Replace</Text>
              </Pressable>
              <Pressable
                disabled={disabled}
                onPress={handleRemove}
                style={[styles.iconActionBtn, styles.removeBtn]}
              >
                <Trash2 size={12} color={COLORS.rust} />
                <Text style={[styles.iconActionText, { color: COLORS.rust }]}>Clear</Text>
              </Pressable>
            </View>
          </View>
        </View>
      )}

      {localError ? (
        <Text accessibilityRole="alert" style={styles.errorText}>
          {localError}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  topMetaRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
  },
  label: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10.5,
    letterSpacing: 1.3,
    textTransform: 'uppercase',
    color: COLORS.inkMuted,
  },
  limitTag: {
    fontFamily: FONTS.mono,
    fontSize: 9.5,
    color: COLORS.inkFaint,
  },
  dropBox: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.ruleStrong,
    backgroundColor: COLORS.stoneHeader,
    padding: SPACING.lg,
    gap: 12,
  },
  helperText: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.inkMuted,
  },
  btnRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  primaryPickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.ink,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  pickerBtnPressed: {
    borderColor: COLORS.forest,
    backgroundColor: COLORS.forest,
  },
  primaryPickerText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.ivory,
  },
  secondaryPickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  secondaryPressed: {
    backgroundColor: COLORS.stone,
    borderColor: COLORS.ink,
  },
  secondaryPickerText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.ink,
  },
  previewCard: {
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
  },
  previewImg: {
    width: '100%',
    height: 190,
    backgroundColor: COLORS.stone,
  },
  previewMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.ruleSubtle,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  previewMetaTextWrap: {
    flex: 1,
  },
  fileName: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 12,
    color: COLORS.ink,
  },
  fileMeta: {
    fontFamily: FONTS.mono,
    fontSize: 10,
    color: COLORS.inkMuted,
    marginTop: 2,
  },
  previewActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.ruleMid,
    backgroundColor: COLORS.ivory,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  removeBtn: {
    borderColor: COLORS.rustBorder,
  },
  iconActionText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11,
    color: COLORS.ink,
  },
  errorText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.rust,
  },
  disabled: {
    opacity: 0.5,
  },
});
