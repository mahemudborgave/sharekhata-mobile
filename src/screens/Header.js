import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  TouchableWithoutFeedback,
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { User, LogOut, ClipboardList, Accessibility } from 'lucide-react-native';
import AppText from '../components/AppText';

const Header = ({ navigation }) => {
  // const navigation = useNavigation();
  const { user, logout } = useAuth();
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      setShowProfileMenu(false);
      // navigation.navigate('Login');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const handleProfileClick = () => {
    setShowProfileMenu(false);
    navigation.navigate('Profile');
  };

  if (!user) return null;

  return (
    <View style={styles.header}>
      <View style={styles.container}>
        <View style={styles.content}>
          {/* Left side - App name */}
          <TouchableOpacity
            onPress={() => navigation.navigate('Dashboard')}
            style={styles.logoContainer}
          >
            <ClipboardList size={28} color="#FFFFFF" />
            <Text style={styles.appName}>SHARE.KHATA</Text>
          </TouchableOpacity>

          {/* Right side - Profile section */}
          <TouchableOpacity
            onPress={() => setShowProfileMenu(!showProfileMenu)}
            style={styles.profileButton}
          >
            <Text style={styles.userName}>
              {user.name.split(' ')[0]}
            </Text>
            <View style={styles.avatarContainer}>
              <Accessibility size={20} color="#FFFFFF" />
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {/* Profile dropdown menu */}
      <Modal
        visible={showProfileMenu}
        transparent={true}
        animationType="none"
        onRequestClose={() => setShowProfileMenu(false)}
      >
        <TouchableWithoutFeedback onPress={() => setShowProfileMenu(false)}>
          <View style={styles.modalOverlay}>
            <View style={styles.dropdownContainer}>
              <View style={styles.dropdown}>
                <TouchableOpacity
                  onPress={handleProfileClick}
                  style={styles.menuItem}
                >
                  <User size={16} color="#374151" />
                  <Text style={styles.menuItemText}>Profile</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleLogout}
                  style={[styles.menuItem, styles.logoutItem]}
                >
                  <LogOut size={16} color="#DC2626" />
                  <Text style={styles.logoutText}>Logout</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    backgroundColor: '#111D6D',
  },
  container: {
    paddingHorizontal: 16,
  },
  content: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    height: 80,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  appName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  profileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  userName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#93C5FD',
  },
  avatarContainer: {
    width: 32,
    height: 32,
    backgroundColor: 'rgba(30, 58, 138, 0.5)',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.0)',
  },
  dropdownContainer: {
    position: 'absolute',
    top: 90,
    right: 16,
    minWidth: 192,
  },
  dropdown: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    paddingVertical: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  menuItemText: {
    fontSize: 14,
    color: '#374151',
  },
  logoutItem: {
    backgroundColor: 'transparent',
  },
  logoutText: {
    fontSize: 14,
    color: '#DC2626',
  },
});

export default Header;