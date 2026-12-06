import { createSlice } from "@reduxjs/toolkit";

export const applyPostLike = (post, userId, liked) => {
  const likes = post.likes ?? [];
  const hasLike = likes.some((item) => (item?._id ?? item) === userId);
  if (liked === hasLike) return;

  post.likes = liked
    ? [...likes, userId]
    : likes.filter((item) => (item?._id ?? item) !== userId);
};

export const serviceSlice = createSlice({
  name: "service",
  initialState: {
    openAddPostModal: false,
    openEditPostModal: false,
    openEditProfileModal: false,
    openEditCommentModal: false,
    anchorE1: null,
    anchorE2: null,
    darkMode: localStorage.getItem("darkMode") === "true",
    myInfo: null,
    allPosts: [],
    postId: null,
    commentId: null,
    commentText: null,
  },
  reducers: {
    addPostModal: (state, action) => {
      state.openAddPostModal = action.payload;
    },
    editProfileModal: (state, action) => {
      state.openEditProfileModal = action.payload;
    },
    editPostModal: (state, action) => {
      state.openEditPostModal = action.payload;
    },
    editCommentModal: (state, action) => {
      state.openEditCommentModal = action.payload;
    },
    toggleMainMenu: (state, action) => {
      state.anchorE1 = action.payload;
    },
    toggleMyMenu: (state, action) => {
      state.anchorE2 = action.payload;
    },
    toggleColorMode: (state) => {
      state.darkMode = !state.darkMode;
      localStorage.setItem("darkMode", state.darkMode);
    },
    addMyInfo: (state, action) => {
      state.myInfo = action.payload.me;
    },
    clearMyInfo: (state) => {
      state.myInfo = null;
    },

    addSingle: (state, action) => {
      let newArr = [...state.allPosts];
      let updatedArr = [action.payload.newPost, ...newArr];
      let uniqueArr = new Set();
      let uniquePosts = updatedArr.filter((e) => {
        if (!uniqueArr.has(e._id)) {
          uniqueArr.add(e._id);
          return true;
        }
        return false;
      });
      state.allPosts = [...uniquePosts];
    },
    addToAllPost: (state, action) => {
      const newPostArr = [...action.payload.posts];
      if (state.allPosts.length === 0) {
        state.allPosts = newPostArr;
        return;
      }
      const existingPosts = [...state.allPosts];
      newPostArr.forEach((e) => {
        const existingIndex = existingPosts.findIndex((i) => {
          return i._id === e._id;
        });
        if (existingIndex !== -1) {
          existingPosts[existingIndex] = e;
        } else {
          existingPosts.push(e);
        }
      });
      state.allPosts = existingPosts;
    },
    updateFeedPost: (state, { payload: update }) => {
      const post = state.allPosts.find((item) => item._id === update._id);
      if (!post) return;
      post.text = update.text;
      if (update.mentions) post.mentions = update.mentions;
      post.media = update.media;
      post.mediaType = update.mediaType;
      if (update.comments) post.comments = update.comments;
      if (update.likes) post.likes = update.likes;
    },
    deleteThePost: (state, { payload: id }) => {
      state.allPosts = state.allPosts.filter((post) => post._id !== id);
    },
    setFeedPostLike: (state, { payload: { id, userId, liked } }) => {
      const post = state.allPosts.find((item) => item._id === id);
      if (post) applyPostLike(post, userId, liked);
    },
    markPostReposted: (state, { payload: { id, userId } }) => {
      if (!userId || state.myInfo?._id !== userId) return;
      const reposts = state.myInfo.reposts ?? [];
      if (!reposts.some((item) => (item?._id ?? item) === id)) {
        state.myInfo.reposts = [...reposts, id];
      }
    },
    addPostId: (state, action) => {
      state.postId = action.payload;
    },
    addCommentId: (state, action) => {
      state.commentId = action.payload;
    },
    addCommentText: (state, action) => {
      state.commentText = action.payload;
    },

    logout: (state) => {
      state.myInfo = null;
      state.allPosts = [];
    },
  },
});

export const {
  addPostId,
  addPostModal,
  editProfileModal,
  editPostModal,
  editCommentModal,
  toggleMainMenu,
  toggleMyMenu,
  toggleColorMode,
  addMyInfo,
  clearMyInfo,
  addSingle,
  addToAllPost,
  deleteThePost,
  updateFeedPost,
  setFeedPostLike,
  markPostReposted,
  addCommentId,
  addCommentText,
  logout,
} = serviceSlice.actions;

export default serviceSlice.reducer;
