import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import "./ProfileManager.css";

const API_URL = "http://localhost:5000";

const mediaUrl = (file) => {
  if (!file) return "";

  if (file.startsWith("http")) {
    return file;
  }

  return `${API_URL}${file}`;
};


/* =========================================
   DEFAULT FORM
========================================= */

const defaultForm = {
  name: "Surya Dev Prasad Kurmi",

  title:
    "Computer Teacher & Software Developer",

  subtitle:
    "Educator • Developer • Technology Enthusiast",

  bio:
    "I am a computer teacher and software developer passionate about education, technology and building useful digital solutions.",

  email: "",

  phone: "",

  address: "",

  website: "",

  github: "",

  linkedin: "",

  facebook: "",

  instagram: "",
};


function ProfileManager() {

  const navigate = useNavigate();


  /* =========================================
     PROFILE
  ========================================= */

  const [profile, setProfile] =
    useState(null);

  const [form, setForm] =
    useState(defaultForm);


  /* =========================================
     STATUS
  ========================================= */

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const [error, setError] =
    useState("");


  /* =========================================
     PROFILE PHOTO
  ========================================= */

  const [profilePhoto, setProfilePhoto] =
    useState(null);

  const [profilePhotoPreview, setProfilePhotoPreview] =
    useState("");


  /* =========================================
     LOGO
  ========================================= */

  const [logo, setLogo] =
    useState(null);

  const [logoPreview, setLogoPreview] =
    useState("");


  /* =========================================
     HERO VIDEO
  ========================================= */

  const [heroVideo, setHeroVideo] =
    useState(null);

  const [heroVideoPreview, setHeroVideoPreview] =
    useState("");


  /* =========================================
     WALKING VIDEO
  ========================================= */

  const [walkingVideo, setWalkingVideo] =
    useState(null);

  const [walkingVideoPreview, setWalkingVideoPreview] =
    useState("");


  /* =========================================
     INITIAL LOAD
  ========================================= */

  useEffect(() => {

    loadProfile();
    loadSettings();

  }, []);


  /* =========================================
     LOAD PROFILE
  ========================================= */

  const loadProfile = async () => {

    try {

      setLoading(true);

      setError("");

      const response =
        await api.get("/profile");


      const data =
        response.data?.data ||
        response.data?.profile ||
        response.data;


      if (data) {

        setProfile(data);


        setForm({

          name:
            data.name ||
            defaultForm.name,

          title:
            data.title ||
            defaultForm.title,

          subtitle:
            data.subtitle ||
            defaultForm.subtitle,

          bio:
            data.bio ||
            defaultForm.bio,

          email:
            data.email || "",

          phone:
            data.phone || "",

          address:
            data.address || "",

          website:
            data.website || "",

          github:
            data.github || "",

          linkedin:
            data.linkedin || "",

          facebook:
            data.facebook || "",

          instagram:
            data.instagram || "",

        });


        /* Profile photo */

        if (data.profile_image) {

          setProfilePhotoPreview(
            mediaUrl(
              data.profile_image
            )
          );

        }


        /* Walking video */

        if (data.walking_video) {

          setWalkingVideoPreview(
            mediaUrl(
              data.walking_video
            )
          );

        }

      }

    } catch (err) {

      console.error(
        "Profile loading error:",
        err
      );

      if (
        err.response?.status === 401
      ) {

        logout();

        return;

      }

      setError(
        err.response?.data?.message ||
        "Unable to load profile information."
      );

    } finally {

      setLoading(false);

    }

  };


  /* =========================================
     LOAD SETTINGS
  ========================================= */

  const loadSettings = async () => {

    try {

      const response =
        await api.get("/settings");


      const settings =
        response.data?.settings ||
        response.data?.data ||
        response.data;


      if (!settings) return;


      /* Logo */

      if (settings.logo) {

        setLogoPreview(
          mediaUrl(
            settings.logo
          )
        );

      }


      /* Hero video */

      if (settings.hero_video) {

        setHeroVideoPreview(
          mediaUrl(
            settings.hero_video
          )
        );

      }


      if (settings.heroVideo) {

        setHeroVideoPreview(
          mediaUrl(
            settings.heroVideo
          )
        );

      }


      /* Walking video */

      if (settings.walking_video) {

        setWalkingVideoPreview(
          mediaUrl(
            settings.walking_video
          )
        );

      }

    } catch (err) {

      console.error(
        "Settings loading error:",
        err
      );

    }

  };


  /* =========================================
     FORM CHANGE
  ========================================= */

  const handleChange = (e) => {

    const {
      name,
      value,
    } = e.target;


    setForm(
      (previous) => ({
        ...previous,
        [name]: value,
      })
    );

  };


  /* =========================================
     SAVE PROFILE
  ========================================= */

  const handleSubmit = async (e) => {

    e.preventDefault();

    try {

      setSaving(true);

      setMessage("");

      setError("");


      const response =
        await api.post(
          "/profile",
          form
        );


      if (response.data?.success) {

        setMessage(
          response.data.message ||
          "Profile information saved successfully."
        );


        await loadProfile();

      }

    } catch (err) {

      console.error(
        "Profile save error:",
        err
      );


      if (
        err.response?.status === 401
      ) {

        logout();

        return;

      }


      setError(
        err.response?.data?.message ||
        "Unable to save profile."
      );

    } finally {

      setSaving(false);

    }

  };


  /* =========================================
     PROFILE PHOTO SELECT
  ========================================= */

  const handleProfilePhotoChange = (
    e
  ) => {

    const file =
      e.target.files?.[0];

    if (!file) return;


    setProfilePhoto(file);


    const preview =
      URL.createObjectURL(file);


    setProfilePhotoPreview(
      preview
    );

  };


  /* =========================================
     UPLOAD PROFILE PHOTO
  ========================================= */

  const uploadProfilePhoto = async () => {

    if (!profilePhoto) {

      setError(
        "Please select a profile photo first."
      );

      return;

    }


    try {

      setSaving(true);

      setMessage("");

      setError("");


      const formData =
        new FormData();


      formData.append(
        "photo",
        profilePhoto
      );


      const response =
        await api.post(
          "/profile/photo",
          formData,
          {
            headers: {
              "Content-Type":
                "multipart/form-data",
            },
          }
        );


      const uploadedPhoto =
        response.data?.profile_image ||
        response.data?.path ||
        response.data?.url;


      if (uploadedPhoto) {

        setProfilePhotoPreview(
          mediaUrl(
            uploadedPhoto
          )
        );

      }


      setProfilePhoto(null);


      setMessage(
        response.data?.message ||
        "Profile photo uploaded successfully."
      );


      await loadProfile();

    } catch (err) {

      console.error(
        "Profile photo upload error:",
        err
      );


      setError(
        err.response?.data?.message ||
        "Unable to upload profile photo."
      );

    } finally {

      setSaving(false);

    }

  };


  /* =========================================
     LOGO SELECT
  ========================================= */

  const handleLogoChange = (
    e
  ) => {

    const file =
      e.target.files?.[0];

    if (!file) return;


    setLogo(file);


    setLogoPreview(
      URL.createObjectURL(file)
    );

  };


  /* =========================================
     UPLOAD LOGO
  ========================================= */

  const uploadLogo = async () => {

    if (!logo) {

      setError(
        "Please select a logo first."
      );

      return;

    }


    try {

      setSaving(true);

      setMessage("");

      setError("");


      const formData =
        new FormData();


      formData.append(
        "logo",
        logo
      );


      const response =
        await api.post(
          "/settings/logo",
          formData,
          {
            headers: {
              "Content-Type":
                "multipart/form-data",
            },
          }
        );


      const uploadedLogo =
        response.data?.logo ||
        response.data?.path ||
        response.data?.url;


      if (uploadedLogo) {

        setLogoPreview(
          mediaUrl(
            uploadedLogo
          )
        );

      }


      setLogo(null);


      setMessage(
        response.data?.message ||
        "Logo uploaded successfully."
      );


      await loadSettings();

    } catch (err) {

      console.error(
        "Logo upload error:",
        err
      );


      setError(
        err.response?.data?.message ||
        "Unable to upload logo."
      );

    } finally {

      setSaving(false);

    }

  };


  /* =========================================
     HERO VIDEO SELECT
  ========================================= */

  const handleHeroVideoChange = (
    e
  ) => {

    const file =
      e.target.files?.[0];

    if (!file) return;


    setHeroVideo(file);


    setHeroVideoPreview(
      URL.createObjectURL(file)
    );

  };


  /* =========================================
     UPLOAD HERO VIDEO
  ========================================= */

  const uploadHeroVideo = async () => {

    if (!heroVideo) {

      setError(
        "Please select a hero video first."
      );

      return;

    }


    try {

      setSaving(true);

      setMessage("");

      setError("");


      const formData =
        new FormData();


      formData.append(
        "video",
        heroVideo
      );


      const response =
        await api.post(
          "/settings/video",
          formData,
          {
            headers: {
              "Content-Type":
                "multipart/form-data",
            },
          }
        );


      const uploadedVideo =
        response.data?.video ||
        response.data?.path ||
        response.data?.url;


      if (uploadedVideo) {

        setHeroVideoPreview(
          mediaUrl(
            uploadedVideo
          )
        );

      }


      setHeroVideo(null);


      setMessage(
        response.data?.message ||
        "Hero video uploaded successfully."
      );


      await loadSettings();

    } catch (err) {

      console.error(
        "Hero video upload error:",
        err
      );


      setError(
        err.response?.data?.message ||
        "Unable to upload hero video."
      );

    } finally {

      setSaving(false);

    }

  };


  /* =========================================
     WALKING VIDEO SELECT
  ========================================= */

  const handleWalkingVideoChange = (
    e
  ) => {

    const file =
      e.target.files?.[0];

    if (!file) return;


    setWalkingVideo(file);


    setWalkingVideoPreview(
      URL.createObjectURL(file)
    );

  };


  /* =========================================
     UPLOAD WALKING VIDEO
  ========================================= */

  const uploadWalkingVideo = async () => {

    if (!walkingVideo) {

      setError(
        "Please select a walking character video or GIF first."
      );

      return;

    }


    try {

      setSaving(true);

      setMessage("");

      setError("");


      const formData =
        new FormData();


      formData.append(
        "video",
        walkingVideo
      );


      const response =
        await api.post(
          "/profile/walking-video",
          formData,
          {
            headers: {
              "Content-Type":
                "multipart/form-data",
            },
          }
        );


      const uploadedVideo =
        response.data?.video ||
        response.data?.walking_video ||
        response.data?.path ||
        response.data?.url;


      if (uploadedVideo) {

        setWalkingVideoPreview(
          mediaUrl(
            uploadedVideo
          )
        );

      }


      setWalkingVideo(null);


      setMessage(
        response.data?.message ||
        "Walking character uploaded successfully."
      );


      await loadProfile();

    } catch (err) {

      console.error(
        "Walking video upload error:",
        err
      );


      setError(
        err.response?.data?.message ||
        "Unable to upload walking character."
      );

    } finally {

      setSaving(false);

    }

  };


  /* =========================================
     RESET PROFILE
  ========================================= */

  const resetProfile = async () => {

    const confirmed =
      window.confirm(
        "Are you sure you want to reset the profile information to the default values?"
      );


    if (!confirmed) return;


    try {

      setSaving(true);

      setMessage("");

      setError("");


      const response =
        await api.post(
          "/profile/reset"
        );


      if (response.data?.success) {

        setMessage(
          response.data.message ||
          "Profile reset to default successfully."
        );


        await loadProfile();

      }

    } catch (err) {

      console.error(
        "Profile reset error:",
        err
      );


      setError(
        err.response?.data?.message ||
        "Unable to reset profile."
      );

    } finally {

      setSaving(false);

    }

  };


  /* =========================================
     LOGOUT
  ========================================= */

  const logout = () => {

    localStorage.removeItem(
      "adminToken"
    );

    localStorage.removeItem(
      "admin"
    );

    navigate(
      "/admin/login"
    );

  };


  /* =========================================
     LOADING
  ========================================= */

  if (loading) {

    return (
      <div className="dashboard-layout profile-manager-page">

        <aside className="dashboard-sidebar">

          <div className="dashboard-logo">

            <h2>
              Portfolio
            </h2>

            <span>
              Admin Panel
            </span>

          </div>

        </aside>


        <main className="dashboard-main">

          <div className="dashboard-loading">

            Loading profile...

          </div>

        </main>

      </div>
    );

  }


  /* =========================================
     PAGE
  ========================================= */

  return (

    <div className="dashboard-layout profile-manager-page">


      {/* =====================================
          SIDEBAR
      ===================================== */}

      <aside className="dashboard-sidebar">

        <div className="dashboard-logo">

          <h2>
            Portfolio
          </h2>

          <span>
            Admin Panel
          </span>

        </div>


        <nav className="dashboard-menu">


          <button
            onClick={() =>
              navigate(
                "/admin/dashboard"
              )
            }
          >
            🏠 Dashboard
          </button>


          <button className="active">
            👤 Profile
          </button>


          <button
            onClick={() =>
              navigate(
                "/admin/projects"
              )
            }
          >
            💼 Projects
          </button>


          <button
            onClick={() =>
              navigate(
                "/admin/skills"
              )
            }
          >
            🛠️ Skills
          </button>


          <button onClick={() => navigate("/admin/education")}>
            🎓 Education
          </button>


          <button onClick={() => navigate("/admin/experience")}>
            💻 Experience
          </button>


          <button onClick={() => navigate("/admin/services")}>
            ⚙️ Services
          </button>


          <button onClick={() => navigate("/admin/messages")}>
            💬 Messages
          </button>


          <button onClick={() => navigate("/admin/social-links")}>
            🔗 Social Links
          </button>


          <button onClick={() => navigate("/admin/settings")}>
            ⚙️ Settings
          </button>


          <button
            className="logout-btn"
            onClick={logout}
          >
            🚪 Logout
          </button>


        </nav>

      </aside>


      {/* =====================================
          MAIN
      ===================================== */}

      <main className="dashboard-main">


        <div className="profile-manager">


          {/* HEADER */}

          <div className="profile-page-header">

            <div>

              <h1>
                Profile Management
              </h1>

              <p>
                Manage your personal
                information and portfolio
                media.
              </p>

            </div>

          </div>


          {/* SUCCESS */}

          {message && (

            <div className="profile-success">

              ✓ {message}

            </div>

          )}


          {/* ERROR */}

          {error && (

            <div className="profile-error">

              ⚠ {error}

            </div>

          )}


          {/* =================================
              PROFILE PHOTO
          ================================= */}

          <section className="profile-card">

            <div className="profile-card-header">

              <h2>
                Profile Photo
              </h2>

              <p>
                This photo is used on
                your portfolio About page.
              </p>

            </div>


            <div className="profile-photo-content">


              <div className="profile-photo-preview-box">

                {profilePhotoPreview ? (

                  <img
                    src={
                      profilePhotoPreview
                    }
                    alt="Profile"
                    className="profile-photo-preview"
                  />

                ) : (

                  <div className="profile-photo-placeholder">
                    👤
                  </div>

                )}

              </div>


              <div className="media-controls">

                <input
                  type="file"
                  accept="
                    image/jpeg,
                    image/png,
                    image/webp,
                    image/gif
                  "
                  onChange={
                    handleProfilePhotoChange
                  }
                />


                <button
                  type="button"
                  className="primary-btn"
                  onClick={
                    uploadProfilePhoto
                  }
                  disabled={
                    saving ||
                    !profilePhoto
                  }
                >

                  {saving
                    ? "Uploading..."
                    : "Upload Profile Photo"}

                </button>


                <small>
                  JPG, PNG, WEBP or GIF.
                  Maximum 5 MB.
                </small>

              </div>

            </div>

          </section>


          {/* =================================
              PERSONAL INFORMATION
          ================================= */}

          <form
            onSubmit={
              handleSubmit
            }
          >

            <section className="profile-card">

              <div className="profile-card-header">

                <h2>
                  Personal Information
                </h2>

                <p>
                  Information displayed
                  throughout your portfolio.
                </p>

              </div>


              <div className="profile-form-grid">


                <div className="form-group">

                  <label>
                    Full Name
                  </label>

                  <input
                    type="text"
                    name="name"
                    value={
                      form.name
                    }
                    onChange={
                      handleChange
                    }
                    placeholder="Your name"
                  />

                </div>


                <div className="form-group">

                  <label>
                    Professional Title
                  </label>

                  <input
                    type="text"
                    name="title"
                    value={
                      form.title
                    }
                    onChange={
                      handleChange
                    }
                    placeholder="Your professional title"
                  />

                </div>


                <div className="form-group full-width">

                  <label>
                    Subtitle
                  </label>

                  <input
                    type="text"
                    name="subtitle"
                    value={
                      form.subtitle
                    }
                    onChange={
                      handleChange
                    }
                    placeholder="Short professional subtitle"
                  />

                </div>


                <div className="form-group full-width">

                  <label>
                    Biography
                  </label>

                  <textarea
                    name="bio"
                    value={
                      form.bio
                    }
                    onChange={
                      handleChange
                    }
                    rows="7"
                    placeholder="Write your biography..."
                  />

                </div>


                <div className="form-group">

                  <label>
                    Email
                  </label>

                  <input
                    type="email"
                    name="email"
                    value={
                      form.email
                    }
                    onChange={
                      handleChange
                    }
                    placeholder="your@email.com"
                  />

                </div>


                <div className="form-group">

                  <label>
                    Phone
                  </label>

                  <input
                    type="text"
                    name="phone"
                    value={
                      form.phone
                    }
                    onChange={
                      handleChange
                    }
                    placeholder="+977..."
                  />

                </div>


                <div className="form-group full-width">

                  <label>
                    Address
                  </label>

                  <input
                    type="text"
                    name="address"
                    value={
                      form.address
                    }
                    onChange={
                      handleChange
                    }
                    placeholder="Your address"
                  />

                </div>

              </div>

            </section>


            {/* =================================
                SOCIAL LINKS
            ================================= */}

            <section className="profile-card">

              <div className="profile-card-header">

                <h2>
                  Social & Website
                </h2>

                <p>
                  Add your public portfolio
                  and social links.
                </p>

              </div>


              <div className="profile-form-grid">


                <div className="form-group">

                  <label>
                    Website
                  </label>

                  <input
                    type="url"
                    name="website"
                    value={
                      form.website
                    }
                    onChange={
                      handleChange
                    }
                    placeholder="https://example.com"
                  />

                </div>


                <div className="form-group">

                  <label>
                    GitHub
                  </label>

                  <input
                    type="url"
                    name="github"
                    value={
                      form.github
                    }
                    onChange={
                      handleChange
                    }
                    placeholder="https://github.com/..."
                  />

                </div>


                <div className="form-group">

                  <label>
                    LinkedIn
                  </label>

                  <input
                    type="url"
                    name="linkedin"
                    value={
                      form.linkedin
                    }
                    onChange={
                      handleChange
                    }
                    placeholder="https://linkedin.com/in/..."
                  />

                </div>


                <div className="form-group">

                  <label>
                    Facebook
                  </label>

                  <input
                    type="url"
                    name="facebook"
                    value={
                      form.facebook
                    }
                    onChange={
                      handleChange
                    }
                    placeholder="https://facebook.com/..."
                  />

                </div>


                <div className="form-group">

                  <label>
                    Instagram
                  </label>

                  <input
                    type="url"
                    name="instagram"
                    value={
                      form.instagram
                    }
                    onChange={
                      handleChange
                    }
                    placeholder="https://instagram.com/..."
                  />

                </div>

              </div>

            </section>


            {/* =================================
                SAVE / RESET
            ================================= */}

            <section className="profile-card">

              <div className="profile-action-buttons">

                <button
                  type="submit"
                  className="primary-btn save-btn"
                  disabled={saving}
                >

                  {saving
                    ? "Saving..."
                    : "💾 Save Information"}

                </button>


                <button
                  type="button"
                  className="danger-btn"
                  onClick={
                    resetProfile
                  }
                  disabled={saving}
                >
                  🔄 Reset to Default
                </button>

              </div>

            </section>

          </form>


          {/* =================================
              LOGO
          ================================= */}

          <section className="profile-card">

            <div className="profile-card-header">

              <h2>
                Website Logo
              </h2>

              <p>
                Upload the logo displayed
                in your website header.
              </p>

            </div>


            <div className="media-upload-layout">


              <div className="logo-preview-box">

                {logoPreview ? (

                  <img
                    src={
                      logoPreview
                    }
                    alt="Website Logo"
                  />

                ) : (

                  <span>
                    No logo
                  </span>

                )}

              </div>


              <div className="media-controls">

                <input
                  type="file"
                  accept="
                    image/png,
                    image/jpeg,
                    image/webp,
                    image/svg+xml
                  "
                  onChange={
                    handleLogoChange
                  }
                />


                <button
                  type="button"
                  className="primary-btn"
                  onClick={
                    uploadLogo
                  }
                  disabled={
                    saving ||
                    !logo
                  }
                >

                  {saving
                    ? "Uploading..."
                    : "Upload Logo"}

                </button>

              </div>

            </div>

          </section>


          {/* =================================
              HERO VIDEO
          ================================= */}

          <section className="profile-card">

            <div className="profile-card-header">

              <h2>
                Hero Video
              </h2>

              <p>
                Background video for the
                homepage hero section.
              </p>

            </div>


            <div className="media-upload-layout">


              <div className="hero-video-preview-box">

                {heroVideoPreview ? (

                  <video
                    src={
                      heroVideoPreview
                    }
                    autoPlay
                    muted
                    loop
                    playsInline
                    controls
                  />

                ) : (

                  <span>
                    No hero video
                  </span>

                )}

              </div>


              <div className="media-controls">

                <input
                  type="file"
                  accept="
                    video/mp4,
                    video/webm,
                    video/quicktime
                  "
                  onChange={
                    handleHeroVideoChange
                  }
                />


                <button
                  type="button"
                  className="primary-btn"
                  onClick={
                    uploadHeroVideo
                  }
                  disabled={
                    saving ||
                    !heroVideo
                  }
                >

                  {saving
                    ? "Uploading..."
                    : "Upload Hero Video"}

                </button>

              </div>

            </div>

          </section>


          {/* =================================
              WALKING CHARACTER
          ================================= */}

          <section className="profile-card">

            <div className="profile-card-header">

              <h2>
                Walking Character
              </h2>

              <p>
                Upload the character animation
                used on the homepage.
              </p>

            </div>


            <div className="media-upload-layout">


              <div className="walking-video-preview-box">

                {walkingVideoPreview ? (

                  walkingVideoPreview
                    .toLowerCase()
                    .endsWith(".gif") ? (

                    <img
                      src={
                        walkingVideoPreview
                      }
                      alt="Walking Character"
                    />

                  ) : (

                    <video
                      src={
                        walkingVideoPreview
                      }
                      autoPlay
                      muted
                      loop
                      playsInline
                    />

                  )

                ) : (

                  <span>
                    No walking character
                  </span>

                )}

              </div>


              <div className="media-controls">

                <input
                  type="file"
                  accept="
                    .mp4,
                    .webm,
                    .mov,
                    .gif,
                    video/mp4,
                    video/webm,
                    video/quicktime,
                    image/gif
                  "
                  onChange={
                    handleWalkingVideoChange
                  }
                />


                <button
                  type="button"
                  className="primary-btn"
                  onClick={
                    uploadWalkingVideo
                  }
                  disabled={
                    saving ||
                    !walkingVideo
                  }
                >

                  {saving
                    ? "Uploading..."
                    : "Upload Character"}

                </button>


                <small>
                  MP4, WebM, MOV or GIF.
                </small>

              </div>

            </div>

          </section>


        </div>

      </main>

    </div>

  );
}


export default ProfileManager;
