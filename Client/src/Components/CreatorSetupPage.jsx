import React, { useEffect, useState } from "react";
import "../css/creator-setup-page.css";
import StatusToast from "./StatusToast";
import validator from "validator";
import axios from "axios";
import { useMutation, useQuery } from "@tanstack/react-query";
import { axiosInstance } from "../utils/axiosInstance";

const fields = [
     {
          name: "displayName",
          label: "Display Name",
          placeholder: "How should supporters know you?",
          fieldOptionsObj: {
               fieldType: "planetext",
               selectionOptions: [],
          },
     },
     {
          name: "gender",
          label: "Gender",
          placeholder: null,
          fieldOptionsObj: {
               fieldType: "selection",
               selectionOptions: ["Male", "Female", "Others"],
          },
     },
     {
          name: "about",
          label: "About",
          placeholder: "Write something about yourself",
          fieldOptionsObj: {
               fieldType: "planetext",
               selectionOptions: [],
          },
     },
     {
          name: "category",
          label: "Creator category",
          placeholder: "e.g. Design, Gaming, Education",
          fieldOptionsObj: {
               fieldType: "planetext",
               selectionOptions: [],
          },
     },
     {
          name: "website",
          label: "Personal website URL",
          placeholder: "https://yourwebsite.com",
          fieldOptionsObj: {
               fieldType: "planetext",
               selectionOptions: [],
          },
     },
];

//IFSC bank fetch object response
// {
//     "MICR": "822002010",
//     "BRANCH": "MURUBAR,GENTHA",
//     "ADDRESS": "DIST,PALAMAU,STATE,JHARKHAND,PIN,822118,",
//     "STATE": "JHARKHAND",
//     "CONTACT": "",
//     "UPI": true,
//     "RTGS": true,
//     "CITY": "PALAMU",
//     "CENTRE": "PALAMAU",
//     "DISTRICT": "PALAMAU",
//     "NEFT": true,
//     "IMPS": true,
//     "SWIFT": null,
//     "ISO3166": "IN-JH",
//     "BANK": "State Bank of India",
//     "BANKCODE": "SBIN",
//     "IFSC": "SBIN0009223"
// }
// 
export default function CreatorSetupPage({ initialValues = {}, onSubmit, onSkip, isSaving = false }) {
     const creatorSetupMutation = useMutation({
          mutationKey: ["setup"],
          mutationFn: async (response) => {
               try {
                    const response = await axiosInstance("/s/me/setup");
                    console.log(response);
                    return response;
               } catch (err) {
                    consol.log(err);
                    throw err;
               }
          },
     });
     const [profile, setProfile] = useState({
          profilePic: "" || null,
          email: "" || null,
          username: "" || null,
          displayName: "" || null,
          gender: "" || null,
          category: "" || null,
          about: "" || null,
          website: "" || null,
     });
     const [bankProfile, setBankProfile] = useState({
          account_holder_name: "" || null,
          account_number: "" || null,
          IFSC_code: "" || null,
          bank_name: "" || null,
          branch_name: "" || null,
          account_type: "" || null,
          isAccountVerified: false,
          UPI_ID: "" || null,
     });
     const [profileSetupCurrentStep, setProfileSetupCurrentStep] = useState(
          () => Number.parseInt(localStorage.getItem("st_profile_setup_step")) || 1,
     );
     const [activeGenderBtn, setActiveGenderBtn] = useState("");
     const [statusToastActive, setStatusToastActive] = useState(false);
     const [statusCodeInfo, setStatusToastInfo] = useState({});
     const [emailInvalid, setEmailInvalid] = useState(false);
     const [userSavedInfo, setUserSavedInfo] = useState(
          () => JSON.parse(localStorage.getItem("user_saved_info")) || {},
     );

     const updateProfile = ({ target: { name, value } }) => {
          setProfile((current) => ({ ...current, [name]: value }));
     };

     // Keep IFSC results separate from the account verification state.
     const [lookup, setLookup] = useState({});
     const bankRequest = React.useRef(null);
     useEffect(() => () => bankRequest.current?.abort(), []);

     // Editing the IFSC clears the fetched bank name and branch address.
     const editIfsc = ({ target: { value } }) => {
          bankRequest.current?.abort();
          setLookup({});
          setProfile((old) => ({ ...old, ifscCode: value.trim().toUpperCase(), bankName: "" }));
     };

     // Look up only the IFSC on click. Never send account details to this API.
     const getBank = async () => {
          const code = profile.ifscCode?.trim().toUpperCase() || "";
          if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(code)) {
               setLookup({ error: "Enter a valid 11-character IFSC code." });
               return;
          }

          bankRequest.current?.abort();
          const controller = new AbortController();
          bankRequest.current = controller;
          setLookup({ loading: true });
          const timeout = setTimeout(() => {
               controller.abort();
               setLookup({ error: "Bank lookup timed out. Please try again." });
          }, 10000);
          
          controller.signal.addEventListener("abort", () => clearTimeout(timeout), { once: true });

          try {
               const { data } = await axios.get(`https://ifsc.razorpay.com/${code}`, {
                    signal: controller.signal,
                    withCredentials: false,
               });
               console.log(data)

               if (controller.signal.aborted) return;

               if (data.IFSC !== code || !data.BANK?.trim() || !data.ADDRESS?.trim()) {
                    setLookup({
                         error: "Branch details unavailable. Check the IFSC.",
                    });
                    return;
               }

               setBankProfile((old) => ({
                    ...old,
                    bank_name: data.BANK.trim(),
                    branch_name: data.BRANCH.trim(),
                    IFSC_code: data.IFSC.trim(),
               }));

               setLookup({
                    code,
                    bank: data.BANK.trim(),
                    branch: data.BRANCH.trim(),
                    address: data.ADDRESS.trim(),
               });
          } catch (error) {
               if (axios.isCancel(error)) return;

               if (error.response?.status === 404) {
                    setLookup({
                         error: "IFSC not found. Check the code and try again.",
                    });
                    return;
               }
               setLookup({
                    error: "Could not fetch bank details. Please try again.",
               });
               
          } finally {
               clearTimeout(timeout);
          }
     };

     const submit = async (event) => {
          event.preventDefault();
          if (profileSetupCurrentStep === 1) {
               const { profilePic, email, username, displayName, gender, category, about, website } = profile;
               const arr = [email, username, displayName, gender, category, about, website];
               if (arr.every((elem) => elem === null)) {
                    setStatusToastInfo({
                         success: false,
                         message: "Please fill out the fields to continue",
                    });
                    setStatusToastActive(true);
                    return;
               }

               // Validation for inputs
               const isEmail = validator.isEmail(email);
               if (!isEmail) {
                    setEmailInvalid("Invalid email");
                    return;
               }

               const isUsernameValid = /^[a-zA-Z0-9_]{3,20}$/.test(username || "");
               if (!isUsernameValid) {
                    setStatusToastInfo({
                         success: false,
                         message: "Username must be 3–20 characters and contain only letters, numbers, or underscores",
                    });
                    setStatusToastActive(true);
                    return;
               }

               const isDisplayNameValid = Boolean(displayName?.trim()) && displayName.trim().length <= 50;
               if (!isDisplayNameValid) {
                    setStatusToastInfo({
                         success: false,
                         message: "Display name is required and must be 50 characters or fewer",
                    });
                    setStatusToastActive(true);
                    return;
               }

               const isGenderValid = ["Male", "Female", "Others"].includes(gender);
               if (!isGenderValid) {
                    setStatusToastInfo({ success: false, message: "Please select a gender" });
                    setStatusToastActive(true);
                    return;
               }

               const isCategoryValid = Boolean(category?.trim()) && category.trim().length <= 60;
               if (!isCategoryValid) {
                    setStatusToastInfo({
                         success: false,
                         message: "Creator category is required and must be 60 characters or fewer",
                    });
                    setStatusToastActive(true);
                    return;
               }

               const isWebsiteValid = !website?.trim() || validator.isURL(website.trim(), { require_protocol: true });
               if (!isWebsiteValid) {
                    setStatusToastInfo({
                         success: false,
                         message: "Please enter a valid website URL including https://",
                    });
                    setStatusToastActive(true);
                    return;
               }

               const LSData = {
                    profilePic,
                    email,
                    username,
                    displayName,
                    gender,
                    category,
                    about,
                    website,
               };
               localStorage.setItem("user_saved_info", JSON.stringify(LSData));
               localStorage.setItem("st_profile_setup_step", 2);
               setProfileSetupCurrentStep(2);
               setStatusToastInfo({
                    success: true,
                    message: "Your information has been saved",
               });
               setStatusToastActive(true);
               console.log("Saved infomation: progress=2");
          }

          if (profileSetupCurrentStep === 2) {
               const accountHolderName = profile.accountHolderName?.trim() || "";
               const accountNumber = profile.accountNumber?.trim() || "";
               const confirmAccountNumber = profile.confirmAccountNumber?.trim() || "";
               const ifscCode = profile.ifscCode?.trim().toUpperCase() || "";
               // Changed: Require a successful lookup for the current IFSC instead of manual bank entry.
               const accountType = profile.accountType || "";
               const upiId = profile.upiId?.trim() || "";
               let validationMessage = "";

               if (!/^[\p{L}][\p{L}\s.'-]{1,99}$/u.test(accountHolderName)) {
                    validationMessage = "Enter the account holder name as registered with the bank";
               } else if (!/^\d{9,18}$/.test(accountNumber)) {
                    validationMessage = "Account number must contain 9 to 18 digits";
               } else if (accountNumber !== confirmAccountNumber) {
                    validationMessage = "Account numbers do not match";
               } else if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifscCode)) {
                    validationMessage = "Enter a valid 11-character IFSC code";
               } else if (lookup.code !== ifscCode || !profile.bankName) {
                    validationMessage = "Click Get bank to fetch details for this IFSC before continuing.";
               } else if (!["savings", "current"].includes(accountType)) {
                    validationMessage = "Please select an account type";
               } else if (upiId && !/^[\w.-]{2,256}@[\w.-]{2,64}$/.test(upiId)) {
                    validationMessage = "Enter a valid UPI ID or leave it blank";
               }

               setStatusToastInfo({
                    success: !validationMessage,
                    message: validationMessage || "Bank details look valid",
               });
               setStatusToastActive(true);
               return;
          }
     };

     const field = (name, label, placeholder, fieldType, type = "text") => {
          if (fieldType === "planetext") {
               return (
                    <div className="st-setup-field" key={name}>
                         <label htmlFor={name}>{label}</label>
                         <input
                              id={name}
                              name={name}
                              type={type}
                              value={profile[name] || ""}
                              onChange={updateProfile}
                              placeholder={placeholder}
                         />
                    </div>
               );
          } else if (fieldType === "selection") {
               return (
                    // Create a field with Ui blended selection dropdown
                    <input type="password" />
               );
          }
     };

     // useEffects
     useEffect(() => {
          const values = Object.values(userSavedInfo);
          console.log(values);
          if (!values.length) {
               setProfileSetupCurrentStep(1);
               return;
          }

          for (const [key, value] of Object.entries(userSavedInfo)) {
               if (key === "gender") setActiveGenderBtn(value);
               updateProfile({ target: { name: key, value: value } });
          }
     }, [userSavedInfo]);
     return (
          <main className="st-setup-page">
               <header className="st-setup-topbar">
                    <a className="st-setup-brand" href="/" aria-label="StreamTips home">
                         <span className="st-setup-brand-mark">S</span>
                         <span>StreamTips</span>
                    </a>
                    <div className="st-setup-top-actions">
                         <span className="st-setup-avatar">
                              {profile.displayName?.trim()?.[0]?.toUpperCase() || "C"}
                         </span>
                    </div>
               </header>

               <div className="st-setup-layout">
                    <aside className="st-setup-sidebar">
                         <div className="st-setup-user">
                              <div className="st-setup-avatar-wrapper">
                                   <span className="st-setup-user-avatar">
                                        {profile.profilePic ? (
                                             <img src={profile.profilePic} alt="Profile" />
                                        ) : (
                                             profile.displayName?.trim()?.[0]?.toUpperCase() || "C"
                                        )}
                                   </span>

                                   <label
                                        htmlFor="profile-pic-upload"
                                        className="st-setup-edit-avatar"
                                        title="Change profile picture"
                                   >
                                        <span>✎</span>
                                   </label>

                                   <input
                                        type="file"
                                        id="profile-pic-upload"
                                        accept="image/*"
                                        hidden
                                        onChange={(e) => {
                                             const file = e.target.files?.[0];
                                             console.log(e.target);
                                             if (file) {
                                                  setProfile((current) => ({
                                                       ...current,
                                                       profilePic: URL.createObjectURL(file),
                                                  }));
                                             }
                                        }}
                                   />
                              </div>
                              <div className="st-setup-sidebar-user-info">
                                   <div>
                                        <strong>{profile.displayName?.trim() || "Your name"}</strong>
                                        <span className="st-setup-user-pronouns">
                                             {profile.gender === "Male"
                                                  ? "he/him"
                                                  : profile.gender === "Female"
                                                    ? "she/her"
                                                    : profile.gender === "Others"
                                                      ? "they/them"
                                                      : "pronouns"}
                                        </span>
                                   </div>

                                   <small>@{profile.username || "yourusername"}</small>
                              </div>
                              <div className="st-setup-sidebar-about">
                                   <span className="st-setup-about-label">ABOUT</span>

                                   <p>
                                        {profile.about?.trim() ||
                                             "Your story starts here. Tell your supporters a little about yourself."}
                                   </p>
                              </div>
                         </div>
                         <div className="st-setup-help">
                              <span>?</span>
                              <div>
                                   <strong>Need a hand?</strong>
                                   <small>Set up your page at your own pace.</small>
                              </div>
                         </div>
                    </aside>

                    <section className="st-setup-content">
                         <div className="st-setup-heading">
                              <div>
                                   <p className="st-setup-eyebrow">LET'S GET YOU STARTED</p>
                                   <h1>
                                        {profileSetupCurrentStep === 1
                                             ? "Set up your profile"
                                             : "Connect your bank account"}
                                   </h1>
                                   <p className="st-setup-subtitle">
                                        {profileSetupCurrentStep === 1
                                             ? "Let us know you"
                                             : "Link your bank account to start receiving tips when you go live."}
                                   </p>
                              </div>
                              <div className="st-setup-progress">
                                   <small>PROFILE SETUP</small>
                                   <strong>
                                        Step {profileSetupCurrentStep} <em>of</em> 2
                                   </strong>
                                   <div>
                                        <span
                                             style={{
                                                  width: profileSetupCurrentStep === 1 ? "50%" : "100%",
                                             }}
                                        />
                                   </div>
                              </div>
                         </div>
                         {profileSetupCurrentStep === 1 ? (
                              <div className="st-setup-form">
                                   <div className="st-setup-two-col">
                                        {field("email", "Email", "e.g. example@email.com", "planetext")}
                                        {field("username", "Username", "Choose a unique username", "planetext")}
                                   </div>
                                   <div className="st-setup-rows">
                                        {fields.map(({ name, label, placeholder, fieldOptionsObj, type }) => {
                                             const { fieldType, selectionOptions } = fieldOptionsObj;
                                             if (fieldType === "planetext") {
                                                  return (
                                                       <div className="st-setup-row" key={name}>
                                                            <label htmlFor={name}>{label}</label>
                                                            <input
                                                                 id={name}
                                                                 name={name}
                                                                 type={type || "text"}
                                                                 value={profile[name] || ""}
                                                                 onChange={updateProfile}
                                                                 placeholder={placeholder}
                                                            />
                                                       </div>
                                                  );
                                             } else if (fieldType === "selection") {
                                                  return (
                                                       <div className="st-setup-row">
                                                            <label htmlFor={name}>{label}</label>
                                                            <div className="st-setup-selection-btns">
                                                                 {selectionOptions.map((option) => (
                                                                      <button
                                                                           onClick={(event) => {
                                                                                setActiveGenderBtn(option);
                                                                                updateProfile({
                                                                                     target: {
                                                                                          name: "gender",
                                                                                          value: option,
                                                                                     },
                                                                                });
                                                                           }}
                                                                           className={`st-setup-selection-btn ${
                                                                                activeGenderBtn === option ? option : ""
                                                                           }`}
                                                                      >
                                                                           {option}
                                                                      </button>
                                                                 ))}
                                                            </div>
                                                       </div>
                                                  );
                                             }
                                        })}
                                   </div>

                                   {/* Create a pop up toast for status*/}
                                   <footer className="st-setup-footer">
                                        <p>
                                             <span>♧</span> Your information is protected and kept secure.
                                        </p>
                                        <div>
                                             {onSkip && (
                                                  <button type="button" className="st-setup-skip" onClick={onSkip}>
                                                       Do this later
                                                  </button>
                                             )}
                                             <button onClick={submit} className="st-setup-submit" disabled={isSaving}>
                                                  {isSaving ? "Saving..." : "Save & continue"}{" "}
                                                  {!isSaving && <b>&gt;</b>}
                                             </button>
                                        </div>
                                   </footer>
                              </div>
                         ) : (
                              // Need to built every component separatly
                              <div className="st-setup-form st-setup-payout-form">
                                   {/* Account holder */}
                                   <div className="st-setup-row">
                                        <label htmlFor="accountHolderName">Account holder name</label>
                                        <input
                                             id="accountHolderName"
                                             name="accountHolderName"
                                             type="text"
                                             value={profile.accountHolderName || ""}
                                             onChange={updateProfile}
                                             placeholder="Name as registered with your bank"
                                        />
                                   </div>

                                   {/* Account number */}
                                   <div className="st-setup-two-col">
                                        <div className="st-setup-row">
                                             <label htmlFor="accountNumber">Account number</label>
                                             <input
                                                  id="accountNumber"
                                                  name="accountNumber"
                                                  type="password"
                                                  value={profile.accountNumber || ""}
                                                  onChange={updateProfile}
                                                  placeholder="Enter account number"
                                             />
                                        </div>

                                        <div className="st-setup-row">
                                             <label htmlFor="confirmAccountNumber">Confirm account number</label>
                                             <input
                                                  id="confirmAccountNumber"
                                                  name="confirmAccountNumber"
                                                  type="password"
                                                  value={profile.confirmAccountNumber || ""}
                                                  onChange={updateProfile}
                                                  placeholder="Re-enter account number"
                                             />
                                        </div>
                                   </div>

                                   {/* Bank details */}
                                   {/* Changed: Use one full-width IFSC row without a manual bank name input. */}
                                   <div className="st-setup-row st-ifsc-row">
                                        <label htmlFor="ifscCode">IFSC code</label>
                                        <div className="st-ifsc-controls">
                                             <input
                                                  id="ifscCode"
                                                  name="ifscCode"
                                                  type="text"
                                                  value={profile.ifscCode || ""}
                                                  onChange={editIfsc}
                                                  placeholder="e.g. SBIN0001234"
                                             />
                                             <button
                                                  type="button"
                                                  className="st-get-bank"
                                                  onClick={getBank}
                                                  disabled={lookup.loading}
                                             >
                                                  {lookup.loading ? "Loading…" : "Get Bank"}
                                             </button>
                                        </div>
                                   </div>
                                   {/* Display the fetched bank name and address below the IFSC row. */}
                                   <div className="st-bank-result" role="status" aria-live="polite">
                                        {lookup.error && <span className="st-bank-error">{lookup.error}</span>}
                                        {lookup.address && (
                                             <>
                                                  <strong>
                                                       {lookup.bank} ( {lookup.branch} )
                                                  </strong>
                                                  {lookup.address}
                                             </>
                                        )}
                                   </div>

                                   {/* Account type */}
                                   <div className="st-setup-row">
                                        <label htmlFor="accountType">Account type</label>
                                        <select
                                             id="accountType"
                                             name="accountType"
                                             value={profile.accountType || ""}
                                             onChange={updateProfile}
                                        >
                                             <option value="" disabled>
                                                  Select account type
                                             </option>
                                             <option value="savings">Savings</option>
                                             <option value="current">Current</option>
                                        </select>
                                   </div>

                                   {/* Verification */}
                                   <div className="st-setup-account-verify">
                                        <div>
                                             <strong>Verify bank account</strong>
                                             <small>
                                                  Verify that your bank account details are correct before uploading.
                                             </small>
                                        </div>

                                        <button type="button" className="st-setup-verify-btn">
                                             Verify account
                                        </button>
                                   </div>

                                   <div className="st-setup-divider" />

                                   {/* Optional UPI */}
                                   <div className="st-setup-payout-heading st-setup-upi-heading">
                                        <div>
                                             <span className="st-setup-section-label">OPTIONAL</span>
                                             <h3>UPI details</h3>
                                             <p>
                                                  You can also add a UPI ID if you want to receive payments through UPI.
                                             </p>
                                        </div>
                                   </div>

                                   <div className="st-setup-row">
                                        <label htmlFor="upiId">UPI ID</label>
                                        <input
                                             id="upiId"
                                             name="upiId"
                                             type="text"
                                             value={profile.upiId || ""}
                                             onChange={updateProfile}
                                             placeholder="yourname@upi"
                                        />
                                   </div>

                                   {/* Footer */}
                                   <footer className="st-setup-footer">
                                        <p>
                                             <span>♧</span>
                                             Your payment information is kept secure.
                                        </p>

                                        <div>
                                             <button
                                                  type="button"
                                                  onClick={submit}
                                                  className="st-setup-submit"
                                                  disabled={isSaving}
                                             >
                                                  {isSaving ? "Uploading..." : "Upload"}
                                                  {!isSaving && <b>&gt;</b>}
                                             </button>
                                        </div>
                                   </footer>
                              </div>
                         )}
                    </section>
               </div>
               {statusToastActive && (
                    <StatusToast
                         success={statusCodeInfo.success}
                         message={statusCodeInfo.message}
                         onClose={() => {
                              setStatusToastActive(false);
                         }}
                    ></StatusToast>
               )}
          </main>
     );
}
