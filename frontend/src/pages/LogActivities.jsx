import { useCallback, useEffect, useState } from 'react';
import {
    Avatar,
    Button,
    Card,
    DatePicker,
    Grid,
    Input,
    Space,
    Table,
    Tag,
    Tooltip,
} from 'antd';
import {
    ClockCircleOutlined,
    CloseCircleOutlined,
    LaptopOutlined,
    MobileOutlined,
    ReloadOutlined,
    SafetyCertificateOutlined,
    SearchOutlined,
    TabletOutlined,
    UserOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import moment from 'moment';
import Swal from 'sweetalert2';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { getSessionToken, getSessionUser } from '../authSession';
import { HeadNavbar } from '../components';

const { RangePicker } = DatePicker;
const { useBreakpoint } = Grid;

const DeviceIcon = ({ type }) => {
    if (type === 'Handphone') return <MobileOutlined />;
    if (type === 'Tablet') return <TabletOutlined />;
    return <LaptopOutlined />;
};

const datePresets = [
    { label: 'Hari ini', value: [dayjs().startOf('day'), dayjs().endOf('day')] },
    { label: '7 hari terakhir', value: [dayjs().subtract(6, 'day').startOf('day'), dayjs().endOf('day')] },
    { label: '30 hari terakhir', value: [dayjs().subtract(29, 'day').startOf('day'), dayjs().endOf('day')] },
    { label: 'Bulan ini', value: [dayjs().startOf('month'), dayjs().endOf('month')] },
];

const LogActivities = () => {
    const screens = useBreakpoint();
    const navigate = useNavigate();
    const user = getSessionUser() || { role: 'guest' };
    const isAdmin = user.role === 'admin';
    const token = getSessionToken();

    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(false);
    const [dateRange, setDateRange] = useState(null);
    const [pagination, setPagination] = useState({ current: 1, pageSize: 8 });

    const fetchLogs = useCallback(async (range = null) => {
        if (!isAdmin || !token) return;

        setLoading(true);
        try {
            const params = range?.[0] && range?.[1]
                ? {
                    startDate: range[0].format('YYYY-MM-DD'),
                    endDate: range[1].format('YYYY-MM-DD'),
                }
                : {};
            const response = await api.get('/activity-logs', { params });
            const dataWithKey = response.data.data.map((item, index) => ({
                ...item,
                key: item.id || `${item.user_id}-${item.login_at}-${index}`,
            }));
            setLogs(dataWithKey);
        } catch (error) {
            console.error('Error Fetch Logs:', error);
            const status = error.response?.status;
            if (status === 401 || status === 403) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Sesi tidak valid',
                    text: 'Silakan login ulang.',
                    confirmButtonText: 'Login',
                }).then(() => {
                    sessionStorage.clear();
                    window.location.href = '/login';
                });
            } else {
                Swal.fire('Gagal memuat log', error.response?.data?.message || 'Silakan coba kembali.', 'error');
            }
        } finally {
            setLoading(false);
        }
    }, [isAdmin, token]);

    useEffect(() => {
        if (!isAdmin) {
            Swal.fire({
                icon: 'error',
                title: 'Akses Ditolak',
                text: 'Halaman Log Activities hanya tersedia untuk Administrator.',
                confirmButtonText: 'Kembali ke Dashboard',
                confirmButtonColor: '#d33',
                allowOutsideClick: false,
            }).then(() => navigate('/dashboard', { replace: true }));
            return;
        }

        if (!token) {
            Swal.fire('Error', 'Token hilang, login ulang.', 'error');
            return;
        }
        fetchLogs();
    }, [fetchLogs, isAdmin, navigate, token]);

    const getAvatarSrc = filename => {
        if (!filename) return null;
        if (filename.startsWith('http')) return filename;
        return `${import.meta.env.VITE_API_URL}/public/uploads/${filename}`;
    };

    const handleDateChange = range => {
        setDateRange(range);
        setPagination(current => ({ ...current, current: 1 }));
        fetchLogs(range);
    };

    const resetDateFilter = () => handleDateChange(null);

    const columns = [
        {
            title: 'No',
            key: 'index',
            width: 70,
            fixed: screens.md ? 'left' : false,
            align: 'center',
            render: (_text, _record, index) => (
                <b>{((pagination.current - 1) * pagination.pageSize) + index + 1}</b>
            ),
        },
        {
            title: 'User Login',
            dataIndex: 'username',
            key: 'username',
            width: 220,
            filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }) => (
                <div style={{ padding: 8 }} onKeyDown={event => event.stopPropagation()}>
                    <Input
                        placeholder="Cari username"
                        value={selectedKeys[0]}
                        onChange={event => setSelectedKeys(event.target.value ? [event.target.value] : [])}
                        onPressEnter={() => confirm()}
                        style={{ marginBottom: 8, display: 'block' }}
                    />
                    <Space>
                        <Button type="primary" onClick={() => confirm()} icon={<SearchOutlined />} size="small">
                            Cari
                        </Button>
                        <Button onClick={() => clearFilters?.()} size="small">Reset</Button>
                    </Space>
                </div>
            ),
            filterIcon: filtered => <SearchOutlined style={{ color: filtered ? '#1890ff' : undefined }} />,
            onFilter: (value, record) => (record.username || '').toLowerCase().includes(value.toLowerCase()),
            render: (text, record) => (
                <div className="log-user-cell">
                    <Avatar
                        src={getAvatarSrc(record.avatar)}
                        icon={<UserOutlined />}
                        style={{ backgroundColor: record.role === 'admin' ? '#fde3cf' : '#87d068', flexShrink: 0 }}
                    />
                    <div>
                        <strong>{text}</strong>
                        <span>ID: {record.user_id}</span>
                    </div>
                </div>
            ),
        },
        {
            title: 'Role',
            dataIndex: 'role',
            key: 'role',
            align: 'center',
            width: 110,
            filters: [
                { text: 'Admin', value: 'admin' },
                { text: 'User', value: 'user' },
            ],
            onFilter: (value, record) => record.role === value,
            render: role => (
                <Tag color={role === 'admin' ? 'red' : 'green'} className="log-role-tag">
                    {role ? role.toUpperCase() : '-'}
                </Tag>
            ),
        },
        {
            title: 'Perangkat Login',
            key: 'device',
            width: 330,
            filters: [
                { text: 'Handphone', value: 'Handphone' },
                { text: 'Tablet', value: 'Tablet' },
                { text: 'Laptop / PC', value: 'Laptop / PC' },
                { text: 'Tidak diketahui', value: 'Tidak diketahui' },
            ],
            onFilter: (value, record) => (record.device_type || 'Tidak diketahui') === value,
            render: (_value, record) => {
                const type = record.device_type || 'Tidak diketahui';
                const details = [record.operating_system, record.browser_name].filter(Boolean).join(' • ');
                const networkDetails = [record.screen_resolution, record.ip_address ? `IP ${record.ip_address}` : null]
                    .filter(Boolean)
                    .join(' • ');
                return (
                    <Tooltip title={record.user_agent || 'Log lama belum memiliki User-Agent'} placement="topLeft">
                        <div className="log-device-cell">
                            <span className="log-device-cell__icon"><DeviceIcon type={type} /></span>
                            <div>
                                <div className="log-device-cell__title">
                                    <strong>{record.device_name || 'Perangkat tidak diketahui'}</strong>
                                    <Tag>{type}</Tag>
                                </div>
                                <span>{details || 'Detail perangkat belum tersedia'}</span>
                                {networkDetails && <span>{networkDetails}</span>}
                                {(record.timezone || record.language) && (
                                    <span>{[record.timezone, record.language].filter(Boolean).join(' • ')}</span>
                                )}
                            </div>
                        </div>
                    </Tooltip>
                );
            },
        },
        {
            title: 'Waktu Login',
            dataIndex: 'login_at',
            key: 'login_at',
            width: 220,
            sorter: (first, second) => moment(first.login_at).unix() - moment(second.login_at).unix(),
            defaultSortOrder: 'descend',
            render: date => (
                <div className="log-time-cell">
                    <ClockCircleOutlined />
                    <span>{moment(date).format('DD MMM YYYY')}</span>
                    <i>|</i>
                    <strong>{moment(date).format('HH:mm')}</strong>
                </div>
            ),
        },
    ];

    if (!isAdmin) return null;

    return (
        <div>
            <HeadNavbar
                title="Zipal Logs Activities"
                icon={<SafetyCertificateOutlined />}
                description="Audit sistem login pengguna beserta waktu dan detail perangkat yang digunakan"
            />

            <div className="log-activities-page">
                <div className="log-toolbar">
                    <div className="log-toolbar__summary">
                        <span>Total Logs</span>
                        <strong>{logs.length}</strong>
                        <small>{dateRange ? 'sesuai rentang tanggal' : 'seluruh record'}</small>
                    </div>
                    <div className="log-toolbar__filters">
                        <div className="log-date-filter">
                            <span>Filter tanggal login</span>
                            <RangePicker
                                value={dateRange}
                                onChange={handleDateChange}
                                presets={datePresets}
                                format="DD MMM YYYY"
                                placeholder={['Tanggal awal', 'Tanggal akhir']}
                                allowClear
                                disabled={loading}
                                inputReadOnly={!screens.md}
                            />
                        </div>
                        <Button
                            icon={<CloseCircleOutlined />}
                            onClick={resetDateFilter}
                            disabled={!dateRange || loading}
                        >
                            Reset Filter
                        </Button>
                        <Tooltip title="Muat ulang data log">
                            <Button type="primary" icon={<ReloadOutlined />} onClick={() => fetchLogs(dateRange)} loading={loading}>
                                Refresh Data
                            </Button>
                        </Tooltip>
                    </div>
                </div>

                <Card className="log-table-card" variant="borderless" styles={{ body: { padding: 0 } }}>
                    <Table
                        columns={columns}
                        dataSource={logs}
                        pagination={{
                            ...pagination,
                            showSizeChanger: true,
                            pageSizeOptions: [8, 16, 32, 64],
                            showTotal: (total, range) => screens.md
                                ? `${range[0]}-${range[1]} dari ${total} logs`
                                : `${total} Logs`,
                            size: screens.md ? 'default' : 'small',
                        }}
                        onChange={nextPagination => setPagination({
                            current: nextPagination.current || 1,
                            pageSize: nextPagination.pageSize || 8,
                        })}
                        loading={loading}
                        scroll={{ x: 1180 }}
                        rowClassName={record => record.role === 'admin' ? 'log-row-admin' : ''}
                    />
                </Card>
            </div>
        </div>
    );
};

export default LogActivities;
