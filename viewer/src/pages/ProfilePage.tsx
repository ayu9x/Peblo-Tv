import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Pencil, LogOut } from 'lucide-react';
import { useProfiles, AVATARS, type Profile } from '../context/ProfileContext';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../context/LanguageContext';

type Mode = 'select' | 'manage' | 'add' | 'edit';

export default function ProfilePage() {
  const { profiles, isLoaded, addProfile, updateProfile, deleteProfile, setActiveProfile } = useProfiles();
  const { logout } = useAuth();
  const { t } = useLanguage();
  const [mode, setMode] = useState<Mode>('select');
  const [editingProfile, setEditingProfile] = useState<Profile | null>(null);
  const navigate = useNavigate();

  // Form State
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState(AVATARS[0]);

  if (!isLoaded) return null;

  const handleManageClick = () => {
    setMode(mode === 'manage' ? 'select' : 'manage');
  };

  const handleProfileClick = (profile: Profile) => {
    if (mode === 'manage') {
      setEditingProfile(profile);
      setName(profile.name);
      setAvatar(profile.avatar);
      setMode('edit');
    } else {
      setActiveProfile(profile);
      navigate('/browse');
    }
  };

  const handleAddClick = () => {
    setName('');
    setAvatar(AVATARS[Math.floor(Math.random() * AVATARS.length)]);
    setMode('add');
  };

  const handleSaveAdd = () => {
    if (name.trim()) {
      addProfile(name.trim(), avatar);
      setMode('select');
    }
  };

  const handleSaveEdit = () => {
    if (name.trim() && editingProfile) {
      updateProfile(editingProfile.id, name.trim(), avatar);
      setMode('manage');
      setEditingProfile(null);
    }
  };

  const handleDelete = () => {
    if (editingProfile) {
      deleteProfile(editingProfile.id);
      setMode('manage');
      setEditingProfile(null);
    }
  };

  // ----------------------------------------------------
  // ADD / EDIT FORM VIEW
  // ----------------------------------------------------
  if (mode === 'add' || mode === 'edit') {
    const isEdit = mode === 'edit';
    return (
      <div className="min-h-screen bg-[#141414] flex flex-col items-center justify-center pt-20 pb-16 px-[4%]">
        <div className="w-full max-w-2xl mx-auto animate-fade-in">
          <h1 className="text-3xl md:text-5xl font-medium text-white mb-8 tracking-wide">
            {isEdit ? 'Edit Profile' : 'Add Profile'}
          </h1>
          <hr className="border-[#333] mb-8" />
          
          <div className="flex flex-col md:flex-row gap-8 mb-8">
            <div className="flex flex-col gap-4">
              <div className="w-24 h-24 md:w-32 md:h-32 rounded-md overflow-hidden bg-[#333]">
                <img src={avatar} alt="Avatar" className="w-full h-full object-cover" />
              </div>
            </div>
            
            <div className="flex-1 flex flex-col gap-6">
              <input 
                type="text" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Name"
                autoFocus
                className="w-full bg-[#666] text-white px-4 py-3 rounded-sm text-lg focus:outline-none focus:ring-2 focus:ring-white"
              />
              
              <div>
                <h3 className="text-white text-lg mb-3">Choose an Avatar</h3>
                <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
                  {AVATARS.map((url, i) => (
                    <button
                      key={i}
                      onClick={() => setAvatar(url)}
                      className={`relative w-full aspect-square rounded-sm overflow-hidden transition-all ${
                        avatar === url ? 'ring-2 ring-white scale-110 z-10' : 'opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img src={url} alt={`Avatar option ${i}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
          
          <hr className="border-[#333] mb-8" />
          
          <div className="flex flex-wrap items-center gap-4">
            <button 
              onClick={isEdit ? handleSaveEdit : handleSaveAdd}
              disabled={!name.trim()}
              className="px-6 py-2 bg-white text-black font-bold text-lg rounded-sm hover:bg-[#c00] hover:text-white transition-colors disabled:opacity-50"
            >
              Save
            </button>
            <button 
              onClick={() => setMode(isEdit ? 'manage' : 'select')}
              className="px-6 py-2 border border-[#808080] text-[#808080] font-medium text-lg rounded-sm hover:text-white hover:border-white transition-colors"
            >
              Cancel
            </button>
            {isEdit && (
              <button 
                onClick={handleDelete}
                className="px-6 py-2 border border-[#808080] text-[#808080] font-medium text-lg rounded-sm hover:text-white hover:border-white transition-colors ml-auto"
              >
                Delete Profile
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // SELECT / MANAGE PROFILES VIEW
  // ----------------------------------------------------
  return (
    <div className="min-h-screen bg-[#141414] flex flex-col items-center justify-center pt-20 pb-16 px-[4%]">
      <div className="w-full max-w-4xl mx-auto flex flex-col items-center animate-fade-in">
        <h1 className="text-3xl md:text-5xl font-medium text-white mb-8 tracking-wide">
          {mode === 'manage' ? 'Manage Profiles:' : "Who's watching?"}
        </h1>

        <div className="flex flex-wrap justify-center gap-4 md:gap-8 mb-12">
          {profiles.map((profile) => (
            <button 
              key={profile.id} 
              onClick={() => handleProfileClick(profile)}
              className="group flex flex-col items-center gap-3 w-24 md:w-36 transition-all relative"
            >
              <div className={`relative w-24 h-24 md:w-36 md:h-36 rounded-md overflow-hidden bg-[#333] border-2 transition-colors duration-200 ${
                mode === 'manage' ? 'border-transparent group-hover:border-white' : 'border-transparent group-hover:border-white'
              }`}>
                <img src={profile.avatar} alt={profile.name} className={`w-full h-full object-cover ${mode === 'manage' ? 'opacity-50' : ''}`} />
                
                {mode === 'manage' && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Pencil className="w-8 h-8 md:w-10 md:h-10 text-white" />
                  </div>
                )}
              </div>
              <span className={`font-medium text-sm md:text-base transition-colors duration-200 ${
                mode === 'manage' ? 'text-white' : 'text-[#808080] group-hover:text-white'
              }`}>
                {profile.name}
              </span>
            </button>
          ))}

          {/* Add Profile Button */}
          {profiles.length < 5 && (
            <button 
              onClick={handleAddClick}
              className="group flex flex-col items-center gap-3 w-24 md:w-36 transition-all"
            >
              <div className="relative flex items-center justify-center w-24 h-24 md:w-36 md:h-36 rounded-md overflow-hidden bg-transparent border-2 border-transparent group-hover:bg-[#e5e5e5] transition-colors duration-200">
                <Plus className="w-12 h-12 md:w-16 md:h-16 text-[#808080] group-hover:text-black transition-colors duration-200" />
              </div>
              <span className="text-[#808080] group-hover:text-white font-medium text-sm md:text-base transition-colors duration-200">
                Add Profile
              </span>
            </button>
          )}
        </div>

        <div className="flex flex-col items-center gap-6 mt-12">
          <button 
            onClick={handleManageClick}
            className={`px-6 py-2 border tracking-widest text-sm md:text-base font-medium transition-colors duration-200 uppercase ${
              mode === 'manage' 
                ? 'bg-white text-black border-white hover:bg-[#c00] hover:text-white hover:border-[#c00]' 
                : 'border-[#808080] text-[#808080] hover:text-white hover:border-white'
            }`}
          >
            {mode === 'manage' ? 'Done' : 'Manage Profiles'}
          </button>

          <button 
            onClick={() => {
              setActiveProfile(null);
              logout();
              navigate('/');
            }}
            className="flex items-center gap-2 text-[#808080] hover:text-white transition-colors py-2 px-4 rounded hover:bg-white/5 uppercase tracking-widest text-sm font-medium"
          >
            <LogOut className="w-4 h-4" />
            {t('btn.signout')}
          </button>
        </div>
      </div>
    </div>
  );
}
