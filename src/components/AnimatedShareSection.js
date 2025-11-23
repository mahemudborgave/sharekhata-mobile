import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Animated,
  StyleSheet,
  Easing,
} from 'react-native';
import { Share2, ChevronUp, ChevronDown, Copy, Check, MessageSquare, MessageCircleHeart } from 'lucide-react-native';

const AnimatedShareSection = ({ handleShare, copied }) => {
  const [showShareSection, setShowShareSection] = useState(false);
  const animationHeight = useRef(new Animated.Value(0)).current;
  const rotateChevron = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(animationHeight, {
        toValue: showShareSection ? 1 : 0,
        duration: 300,
        easing: Easing.bezier(0.4, 0.0, 0.2, 1),
        useNativeDriver: false,
      }),
      Animated.timing(rotateChevron, {
        toValue: showShareSection ? 1 : 0,
        duration: 300,
        easing: Easing.bezier(0.4, 0.0, 0.2, 1),
        useNativeDriver: true,
      }),
    ]).start();
  }, [showShareSection]);

  const maxHeight = animationHeight.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 100], // Adjust this based on your content height
  });

  const chevronRotate = rotateChevron.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  const toggleSection = () => {
    setShowShareSection(!showShareSection);
  };

  return (
    <View style={styles.shareSection}>
      <TouchableOpacity
        style={styles.shareHeader}
        onPress={toggleSection}
        activeOpacity={0.7}
      >
        <View style={styles.shareHeaderLeft}>
          <Share2 color="#4B5563" size={16} />
          <Text style={styles.shareHeaderText}>Notify Your Friend</Text>
        </View>
        <Animated.View style={{ transform: [{ rotate: chevronRotate }] }}>
          <ChevronDown color="#4B5563" size={20} />
        </Animated.View>
      </TouchableOpacity>

      <Animated.View
        style={[
          styles.shareOptionsContainer,
          {
            maxHeight: maxHeight,
            opacity: animationHeight,
          },
        ]}
      >
        <View style={styles.shareOptions}>
          <TouchableOpacity
            style={styles.shareOption}
            onPress={() => handleShare('copy')}
            activeOpacity={0.7}
          >
            {copied ? (
              <Check color="#059646ff" size={20} />
            ) : (
              <Copy color="#4B5563" size={20} />
            )}
            <Text style={styles.shareOptionText}>
              {copied ? 'Copied!' : 'Copy'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.shareOption}
            onPress={() => handleShare('sms')}
            activeOpacity={0.7}
          >
            <MessageSquare color="#2563EB" size={20} />
            <Text style={styles.shareOptionText}>SMS</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.shareOption}
            onPress={() => handleShare('whatsapp')}
            activeOpacity={0.7}
          >
            <MessageCircleHeart color="#2eb60cff" size={22} />
            <Text style={styles.shareOptionText}>WhatsApp</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  shareSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 16,
    overflow: 'hidden',
  },
  shareHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#FFFFFF',
  },
  shareHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  shareHeaderText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  shareOptionsContainer: {
    overflow: 'hidden',
  },
  shareOptions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 12,
  },
  shareOption: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F9FAFB',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 6,
  },
  shareOptionText: {
    fontSize: 12,
    color: '#374151',
    fontWeight: '500',
  },
});

export default AnimatedShareSection;