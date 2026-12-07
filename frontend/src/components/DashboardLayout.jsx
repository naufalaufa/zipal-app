import { useState, useEffect, useCallback } from 'react'; 
import { AppstoreAddOutlined, AreaChartOutlined, CalendarOutlined, HistoryOutlined, SafetyCertificateOutlined , DollarCircleOutlined, DashboardOutlined, UserOutlined, FileOutlined, LogoutOutlined , EyeOutlined , EyeInvisibleOutlined , WalletOutlined,  TeamOutlined, IdcardOutlined, MenuOutlined, MobileOutlined, TabletOutlined, LaptopOutlined, GlobalOutlined } from '@ant-design/icons';
import { Avatar, Button, Layout, Menu, theme, Modal, Typography, Tag, Divider, Descriptions, Drawer, Grid } from 'antd';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import Swal from 'sweetalert2'
import api from '../api';
import FooterContacts from './FooterContacts';
import ThemeIndicator from './ThemeIndicator';
import GuideTour from './GuideTour';
import { useAutomaticTheme } from '../themeContext';
import { clearSession, getSessionUser } from '../authSession';
import { getCurrentDeviceSummary } from '../utils/deviceInfo';
const avatarFor = user => !user.avatar ? null : user.avatar.startsWith('http') ? user.avatar : `${import.meta.env.VITE_API_URL}/public/uploads/${user.avatar}`;

const DeviceIcon = ({ type }) => {
  if (type === 'Handphone') return <MobileOutlined />;
  if (type === 'Tablet') return <TabletOutlined />;
  return <LaptopOutlined />;
};

const { Header, Content, Footer, Sider } = Layout;
const { Title, Text } = Typography;
const { useBreakpoint } = Grid;

const menuItems = [
  { 
    key: '/dashboard', 
    icon: <DashboardOutlined />,
    label: <span data-guide="menu-dashboard">Dashboard</span>
  },
  {
    key: '/dashboard/history', 
    icon: <HistoryOutlined />,
    label: <span data-guide="menu-history">History</span>
  },
  {
    key: '/dashboard/daily',
    icon: <CalendarOutlined />,
    label: <span data-guide="menu-daily">Daily</span>
  },
  {
    key: '/dashboard/investment',
    icon: <DollarCircleOutlined />,
    label: <span data-guide="menu-investment">Investment</span>
  },
  {
    key: '/dashboard/purpose',
    icon: <TeamOutlined />, 
    label: <span data-guide="menu-purpose">Purpose</span>
  },
  {
    key: '/dashboard/analytics',
    icon: <AreaChartOutlined />,
    label: <span data-guide="menu-analytics">Analytics</span>
  },
  { 
    key: '/dashboard/profile',
    icon: <UserOutlined />,
    label: <span data-guide="menu-profile">Profile</span>
  },
  {
    key: '/dashboard/agreement',
    icon: <FileOutlined />, 
    label: <span data-guide="menu-agreement">Agreement</span>
  },
  {
    key: '/dashboard/logactivities',
    icon: <SafetyCertificateOutlined />, 
    label: <span data-guide="menu-logs">LogActivities</span>
  },
];

const HeaderBalance = ({ label, source, amount, visible, icon, tone, onToggle, onSource }) => (
  <div className={`app-header__balance app-header__balance--${tone}`}>
    <span className="app-header__balance-icon">{icon}</span>
    <div className="app-header__balance-copy">
      <div className="app-header__balance-label">
        <span>{label}</span>
        <button type="button" className="app-header__balance-source" onClick={onSource}>{source}</button>
      </div>
      <div className="app-header__balance-value">
        <strong>{visible ? new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',minimumFractionDigits:0}).format(amount||0) : 'Rp **********'}</strong>
        <button type="button" className="app-header__balance-eye" onClick={onToggle} aria-label={visible?'Sembunyikan nominal saldo':'Tampilkan nominal saldo'}>{visible?<EyeOutlined/>:<EyeInvisibleOutlined/>}</button>
      </div>
    </div>
  </div>
);

const DashboardLayout = () => {
  const mode = useAutomaticTheme();
  const screens = useBreakpoint();
  const isMobile = !screens.lg;
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(getSessionUser() || { username: 'Guest', role: 'guest' });
  const [avatarUrl, setAvatarUrl] = useState(() => avatarFor(currentUser));
  const [cashAvailable, setCashAvailable] = useState(0);
  const [dailyAvailable, setDailyAvailable] = useState(0);
  const [showCashBalance, setShowCashBalance] = useState(false);
  const [showDailyBalance, setShowDailyBalance] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const currentDevice = currentUser.device || getCurrentDeviceSummary();

  const { token: { colorBgContainer, borderRadiusLG } } = theme.useToken();
  const navigate = useNavigate();
  const location = useLocation();

  const updateUserData = useCallback(() => {
    const latestUser = getSessionUser() || { username: 'Guest' };
    setCurrentUser(latestUser);
    
    if (latestUser.avatar) {
      const isCloudinary = latestUser.avatar.startsWith('http');
      if (isCloudinary) {
        setAvatarUrl(latestUser.avatar);
      } else {
        setAvatarUrl(`${import.meta.env.VITE_API_URL}/public/uploads/${latestUser.avatar}?t=${Date.now()}`);
      }
    } else {
      setAvatarUrl(null);
    }
  }, []);

  const fetchSaldoNavbar = useCallback(async () => {
    const now=new Date();
    const [cashResult,dailyResult]=await Promise.allSettled([
      api.get('/summary'),
      api.get('/daily/summary',{params:{year:now.getFullYear(),month:now.getMonth()+1}}),
    ]);
    if (cashResult.status==='fulfilled'&&cashResult.value.data.status==='success') setCashAvailable(cashResult.value.data.data.grand_total||0);
    else if (cashResult.status==='rejected') console.error('Gagal load Cash Available navbar',cashResult.reason);
    if (dailyResult.status==='fulfilled'&&dailyResult.value.data.status==='success') setDailyAvailable(dailyResult.value.data.data.available_balance||0);
    else if (dailyResult.status==='rejected') console.error('Gagal load saldo Daily navbar',dailyResult.reason);
  }, []);

  useEffect(() => {
    const timer=window.setTimeout(fetchSaldoNavbar,0);
    return ()=>window.clearTimeout(timer);
  }, [fetchSaldoNavbar]);

  const LogoutAccount = () => {
     Swal.fire({
      title: 'Do you want to logout?',
      text: currentUser.username,
      imageUrl: avatarUrl, 
      imageWidth: 160,
      imageHeight: 160,
      imageAlt: 'User Avatar',
      icon: !avatarUrl ? 'warning' : undefined, 
      showCancelButton: true,
      confirmButtonColor: '#d33', 
      cancelButtonColor: '#3085d6',
      confirmButtonText: "Yes, Logout",
      cancelButtonText: "Cancel",
      didOpen: () => {
        const image = Swal.getImage();
        if (image) {
            image.style.borderRadius = '50%';
            image.style.objectFit = 'cover';
            image.style.border = '4px solid #eee';
            image.style.boxShadow = '0 4px 10px rgba(0,0,0,0.1)';
        }
      }
    }).then((result) => {
      if (result.isConfirmed) {
        clearSession();
        window.location.replace("/login");
      }
    });
  }

  const refreshAllData = () => {
      updateUserData();
      return fetchSaldoNavbar();
  }

  const showProfileModal = () => { setIsProfileModalOpen(true); };
  const handleProfileModalOk = () => { setIsProfileModalOpen(false); };
  const handleProfileModalCancel = () => { setIsProfileModalOpen(false); };

  const visibleMenuItems = menuItems.filter(item =>
    item.key !== '/dashboard/logactivities' || currentUser.role === 'admin'
  );

  const handleNavigation = ({ key }) => {
    setMobileNavOpen(false);
    navigate(key);
  };


  return (
    <Layout className="app-shell">
      {!isMobile && <Sider width={220} theme={mode} className="app-sidebar" style={{ position: 'relative', height: '100dvh' }}>
        <div className="app-brand" style={{ fontSize: '14px', height: 32, margin: 16, display: 'grid', placeContent: 'center', placeItems: 'center', borderRadius: '10px' }} >
          <p>Zipal Application 📱</p>
        </div>
        
        <Menu 
            theme={mode}
            mode="inline" 
            selectedKeys={[location.pathname]} 
            items={visibleMenuItems}
            onClick={handleNavigation}
        />

        <Button onClick={LogoutAccount} icon={<LogoutOutlined />} style={{ width: '90%', position: 'absolute', bottom: '10px', left: '5%', right: '5%', fontWeight: 'bold' }}>
            Logout
        </Button>
      </Sider>}

      <Drawer
        className="mobile-navigation-drawer"
        placement="left"
        width={292}
        title={<span className="mobile-navigation-drawer__brand">Zipal Application 📱</span>}
        open={isMobile && mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        styles={{ body:{ padding:12 } }}
      >
        <Menu theme={mode} mode="inline" selectedKeys={[location.pathname]} items={visibleMenuItems} onClick={handleNavigation} />
        <Button className="mobile-navigation-drawer__logout" onClick={LogoutAccount} icon={<LogoutOutlined />}>Logout</Button>
      </Drawer>

      <Layout className="app-main-layout">
        <Header className="app-header">
          <div className="app-header__leading">
          {isMobile && <Button className="mobile-nav-trigger" type="text" icon={<MenuOutlined />} onClick={() => setMobileNavOpen(true)} aria-label="Buka menu halaman" />}
          <div className="app-header__balances">
            <div data-guide="cash-available"><HeaderBalance label="Cash Available" source="Dashboard" amount={cashAvailable} visible={showCashBalance} icon={<WalletOutlined/>} tone="cash" onToggle={()=>setShowCashBalance(value=>!value)} onSource={()=>navigate('/dashboard')}/></div>
            <div data-guide="daily-available"><HeaderBalance label="Saldo Daily Tersedia" source="Daily" amount={dailyAvailable} visible={showDailyBalance} icon={<AppstoreAddOutlined/>} tone="daily" onToggle={()=>setShowDailyBalance(value=>!value)} onSource={()=>navigate('/dashboard/daily')}/></div>
          </div>
          </div>
          <div className="app-header__actions">
          <GuideTour role={currentUser.role} isMobile={isMobile} navigationOpen={mobileNavOpen} onNavigationVisibilityChange={setMobileNavOpen} />
          <ThemeIndicator />
          <div className="app-header__profile" onClick={showProfileModal} style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }} >
            <small style={{ textAlign: 'end', marginBottom: 0, fontWeight: '300', display: 'block' }}>
                Hallo {currentUser.username}👋
            </small>
            <Avatar size="large" src={avatarUrl} icon={!avatarUrl && <UserOutlined />} style={{ backgroundColor: avatarUrl ? 'transparent' : '#1890ff', border: '1px solid white' }} />
          </div>
          </div>
        </Header>

        <Content className="app-content">
          <div className="app-content__surface" style={{ background: colorBgContainer, borderRadius: borderRadiusLG }}>
            <Outlet context={{ refreshHeader: refreshAllData }} />
          </div>
        </Content>

        <Footer style={{ textAlign: 'center', flexShrink: 0 }}><FooterContacts /></Footer>
      </Layout>

      <Modal
         className="profile-device-modal"
         title={null}
         open={isProfileModalOpen} 
         onOk={handleProfileModalOk}
         onCancel={handleProfileModalCancel}
         footer={[ <Button key="edit" type="primary" onClick={() => { setIsProfileModalOpen(false); navigate('/dashboard/profile'); }}>Edit Profile </Button>, <Button key="close"
         onClick={handleProfileModalCancel}> Tutup </Button>]}
         centered width={screens.xs ? 'calc(100vw - 24px)' : 520}>
         <div className="profile-modal__body">
            <div className="profile-modal__avatar-wrap">
                <Avatar size={screens.xs ? 112 : 160} src={avatarUrl} icon={!avatarUrl && <UserOutlined />} style={{ backgroundColor: '#e6f7ff', border: '5px solid #1890ff', color: '#1890ff' }} />
                <div style={{ position: 'absolute', bottom: '10px', right: '10px', background: currentUser.role === 'admin' ? '#faad14' : '#52c41a', borderRadius: '50%', padding: '8px', border: '3px solid white', boxShadow: '0 2px 8px rgba(0,0,0,0.15)' }}>
                    <IdcardOutlined style={{ color: 'white', fontSize: '20px' }} /> 
                </div>
            </div>
            <Title level={2} style={{ margin: 0, fontSize: '24px' }}>{currentUser.username}</Title>
            <div style={{ marginTop: '5px' }}>
                <Tag color={currentUser.role === 'admin' ? 'gold' : 'green'} style={{ fontSize: '14px', padding: '5px 12px' }}>
                    {currentUser.role === 'admin' ? 'Administrator' : 'User Member'}
                </Tag>
            </div>
            <Divider style={{ margin: '20px 0' }} />
            <Descriptions column={1} size="middle" style={{ width: '100%' }} contentStyle={{ fontWeight: 'bold' }}>
                <Descriptions.Item label="User ID">
                    <Text copyable style={{ fontSize: '15px' }}>{currentUser.id}</Text>
                  </Descriptions.Item>
                <Descriptions.Item label="Status"> 
                    <Text style={{ color: '#52c41a', fontSize: '15px' }}>● Active Account</Text>
                  </Descriptions.Item>
            </Descriptions>
            <div className="profile-device-card">
              <div className="profile-device-card__heading">
                <span className="profile-device-card__icon"><DeviceIcon type={currentDevice.type} /></span>
                <div>
                  <strong>Perangkat login saat ini</strong>
                  <span>{currentDevice.type || 'Tidak diketahui'}</span>
                </div>
              </div>
              <div className="profile-device-card__grid">
                <div><span>Nama perangkat</span><strong>{currentDevice.name || '-'}</strong></div>
                <div><span>Sistem operasi</span><strong>{currentDevice.operatingSystem || '-'}</strong></div>
                <div><span>Browser</span><strong>{currentDevice.browser || '-'}</strong></div>
                <div><span>Resolusi layar</span><strong>{currentDevice.screenResolution || '-'}</strong></div>
                <div><span>Zona waktu</span><strong>{currentDevice.timezone || '-'}</strong></div>
                <div><span>Bahasa</span><strong>{currentDevice.language || '-'}</strong></div>
                {currentDevice.ipAddress && <div className="profile-device-card__wide"><span>Alamat IP saat login</span><strong><GlobalOutlined /> {currentDevice.ipAddress}</strong></div>}
              </div>
            </div>
         </div>
      </Modal>
    </Layout>
  );
};

export default DashboardLayout;
