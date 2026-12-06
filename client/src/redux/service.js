import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import {
  addMyInfo,
  clearMyInfo,
  addSingle,
  applyPostLike,
  addToAllPost,
  deleteThePost,
  markPostReposted,
  setFeedPostLike,
  updateFeedPost,
} from "./slice";
const SERVER_URL = import.meta.env.VITE_SERVER_URL;

const uploadPostForm = async (baseQuery, { method, url, body }) => {
  if (body.has("video")) {
    // The frontend and API can deploy separately. Older API versions ignore the video field.
    const { data } = await baseQuery("health");
    if (!data?.postVideoMaxBytes) {
      const msg = "Video posting is temporarily unavailable. Your draft is still here.";
      return { error: { status: "CUSTOM_ERROR", error: msg, data: { msg } } };
    }
  }
  return baseQuery({ method, url, body });
};
export const serviceApi = createApi({
  reducerPath: "serviceApi",
  baseQuery: fetchBaseQuery({
    baseUrl: `${SERVER_URL}/api/`,
    credentials: "include",
  }),
  keepUnusedDataFor: 60 * 60 * 24 * 7,
  tagTypes: ["Post", "User", "SearchUser", "Me", "Connections", "Notifications"],
  endpoints: (builder) => ({
    notifications: builder.query({
      query: ({ before }) => ({ url: "notifications", params: before ? { before } : {} }),
      keepUnusedDataFor: 30,
      providesTags: (_result, _error, { viewerId }) => [{ type: "Notifications", id: viewerId }],
    }),
    unreadNotifications: builder.query({
      query: () => "notifications/unread",
      keepUnusedDataFor: 0,
      providesTags: (_result, _error, viewerId) => [{ type: "Notifications", id: viewerId }],
    }),
    markNotificationsRead: builder.mutation({
      query: ({ id }) => ({ url: id ? `notifications/${id}/read` : "notifications/read", method: "PUT" }),
      invalidatesTags: (_result, error, { viewerId }) => error ? [] : [{ type: "Notifications", id: viewerId }],
    }),
    signin: builder.mutation({
      query: (data) => ({
        url: "signin",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Me"],
      async onQueryStarted(arg, { queryFulfilled }) {
        try {
          await queryFulfilled;
          localStorage.setItem("hasSession", "true");
          window.dispatchEvent(new Event("session-change"));
        } catch (err) {
          console.log(err);
        }
      },
    }),
    login: builder.mutation({
      query: (data) => ({
        url: "login",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Me"],
      async onQueryStarted(arg, { queryFulfilled }) {
        try {
          await queryFulfilled;
          localStorage.setItem("hasSession", "true");
          window.dispatchEvent(new Event("session-change"));
        } catch (err) {
          console.log(err);
        }
      },
    }),
    googleLogin: builder.mutation({
      query: (data) => ({
        url: "google",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Me"],

      async onQueryStarted(arg, { queryFulfilled }) {
        try {
          await queryFulfilled;

          localStorage.setItem("hasSession", "true");

          window.dispatchEvent(new Event("session-change"));
        } catch (err) {
          console.log(err);
        }
      },
    }),
    myInfo: builder.query({
      query: () => ({
        url: "me",
        method: "GET",
      }),
      providesTags: ["Me"],
      async onQueryStarted(params, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(addMyInfo(data));
        } catch (err) {
          console.log(err);
        }
      },
    }),
    logoutMe: builder.mutation({
      query: () => ({
        url: "logout",
        method: "POST",
      }),
      invalidatesTags: ["Me"],
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          localStorage.removeItem("hasSession");
          dispatch(clearMyInfo());
          window.dispatchEvent(new Event("session-change"));
        } catch (err) {
          console.log(err);
        }
      },
    }),
    deleteMyAccount: builder.mutation({
      query: (confirmation) => ({ url: "me", method: "DELETE", body: { confirmation } }),
    }),
    userDetails: builder.query({
      query: (id) => ({
        url: `user/${id}`,
        method: "GET",
      }),
      providesTags: (result, _error, id) => {
        const posts = [...(result?.user?.threads ?? []), ...(result?.user?.reposts ?? [])];
        return [
          { type: "User", id },
          ...posts.filter((post) => post?._id).map((post) => ({ type: "Post", id: post._id })),
        ];
      },
    }),
    searchUsers: builder.query({
      query: (query) => ({
        url: `users/search/${encodeURIComponent(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))}`,
        method: "GET",
      }),
      providesTags: (result) => ["SearchUser", ...(result?.users ?? []).map(({ _id }) => ({ type: "SearchUser", id: _id }))],
    }),
    userConnections: builder.query({
      query: ({ id, kind }) => `user/${id}/connections/${kind}`,
      keepUnusedDataFor: 60,
      providesTags: (result, _error, { id, kind, viewerId }) => [
        { type: "Connections", id: `${id}:${kind}` },
        ...(result?.users ?? []).map((user) => ({ type: "Connections", id: `follow:${viewerId}:${user._id}` })),
      ],
    }),
    mentionSuggestions: builder.query({
      query: (prefix) => ({ url: "users/mentions", params: { prefix } }),
      keepUnusedDataFor: 30,
      providesTags: ["SearchUser"],
    }),
    followUser: builder.mutation({
      query: ({ id, following }) => ({
        url: `user/follow/${id}`,
        method: "PUT",
        body: typeof following === "boolean" ? { following } : undefined,
      }),
      invalidatesTags: (_result, error, { id, viewerId }) => error ? [] : [
        { type: "User", id },
        { type: "User", id: viewerId },
        { type: "SearchUser", id },
        { type: "Connections", id: `${id}:followers` },
        { type: "Connections", id: `${viewerId}:following` },
        { type: "Connections", id: `follow:${viewerId}:${id}` },
      ],
    }),
    updateProfile: builder.mutation({
      query: (data) => ({
        url: "update",
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (_result, error) => error ? [] : ["Me", "User", "SearchUser", "Connections"],
    }),

    addPost: builder.mutation({
      queryFn: (body, _api, _options, baseQuery) => uploadPostForm(baseQuery, {
        url: "post",
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, error) => error ? [] : ["Post", "User"],
      async onQueryStarted(params, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(addSingle(data));
        } catch (err) {
          console.log(err);
        }
      },
    }),
    allPost: builder.query({
      query: (page) => ({
        url: `post?page=${page}`,
        method: "GET",
      }),
      providesTags: (result) => {
        return result
          ? [
              ...result.posts.map(({ _id }) => ({ type: "Post", id: _id })),
              { type: "Post", id: "LIST" },
            ]
          : [{ type: "Post", id: "LIST" }];
      },
      async onQueryStarted(params, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(addToAllPost(data));
        } catch (err) {
          console.log(err);
        }
      },
    }),
    deletePost: builder.mutation({
      query: (id) => ({
        url: `post/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, error, id) => error ? [] : [{ type: "Post", id }, "User"],
      async onQueryStarted(id, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(deleteThePost(id));
        } catch {
          // The menu presents the mutation error.
        }
      },
    }),
    likePost: builder.mutation({
      query: ({ id, liked }) => ({
        url: `post/like/${id}`,
        method: "PUT",
        body: { liked },
      }),
      invalidatesTags: (_result, error, { id }) => error ? [] : [{ type: "Post", id }],
      async onQueryStarted({ id, liked }, { dispatch, getState, queryFulfilled }) {
        const userId = getState().service.myInfo?._id;
        if (!userId) return;

        dispatch(setFeedPostLike({ id, userId, liked }));
        const detailPatch = dispatch(serviceApi.util.updateQueryData("singlePost", id, (result) => {
          if (result.post) applyPostLike(result.post, userId, liked);
        }));
        const profileIds = serviceApi.util.selectCachedArgsForQuery(getState(), "userDetails");
        const profilePatches = profileIds.map((profileId) => (
          dispatch(serviceApi.util.updateQueryData("userDetails", profileId, ({ user }) => {
            const posts = [...(user?.threads ?? []), ...(user?.reposts ?? [])];
            posts.filter((post) => post?._id === id).forEach((post) => applyPostLike(post, userId, liked));
          }))
        ));

        try {
          await queryFulfilled;
        } catch {
          if (getState().service.myInfo?._id !== userId) return;
          dispatch(setFeedPostLike({ id, userId, liked: !liked }));
          detailPatch.undo();
          profilePatches.forEach((patch) => patch.undo());
        }
      },
    }),
    singlePost: builder.query({
      query: (id) => ({
        url: `post/${id}`,
        method: "GET",
      }),
      providesTags: (_result, _error, id) => [{ type: "Post", id }],
      async onQueryStarted(_id, { dispatch, queryFulfilled }) {
        try {
          const { data: { post } } = await queryFulfilled;
          if (post) dispatch(updateFeedPost(post));
        } catch {
          // The detail page presents the query error.
        }
      },
    }),
    repost: builder.mutation({
      query: (id) => ({
        url: `repost/${id}`,
        method: "PUT",
      }),
      invalidatesTags: (_result, error) => error ? [] : ["User"],
      async onQueryStarted(id, { dispatch, getState, queryFulfilled }) {
        const userId = getState().service.myInfo?._id;
        try {
          await queryFulfilled;
          dispatch(markPostReposted({ id, userId }));
        } catch {
          // The card presents the mutation error.
        }
      },
    }),
    addComment: builder.mutation({
      query: ({ id, ...data }) => ({
        url: `comment/${id}`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: (_result, error, { id }) => error ? [] : [{ type: "Post", id }, "User"],
    }),
    deleteComment: builder.mutation({
      query: ({ postId, id }) => ({
        url: `comment/${postId}/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, error, { postId }) => error ? [] : [{ type: "Post", id: postId }, "User"],
    }),
    editPost: builder.mutation({
      queryFn: ({ id, data }, _api, _options, baseQuery) => uploadPostForm(baseQuery, {
        url: `post/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (_result, error, { id }) => error ? [] : [{ type: "Post", id }],
      async onQueryStarted(_args, { dispatch, queryFulfilled }) {
        try {
          const { data: { updatedPost } } = await queryFulfilled;
          if (updatedPost) {
            const { _id, text, mentions, media, mediaType } = updatedPost;
            dispatch(updateFeedPost({ _id, text, mentions, media, mediaType }));
          }
        } catch {
          // The edit dialog presents the mutation error.
        }
      },
    }),
    editComment: builder.mutation({
      query: ({ id, text }) => ({
        url: `comment/${id}`,
        method: "PUT",
        body: { text },
      }),
      invalidatesTags: ["User", "Post"],
    }),
  }),
});

export const {
  useNotificationsQuery,
  useUnreadNotificationsQuery,
  useMarkNotificationsReadMutation,
  useSigninMutation,
  useLoginMutation,
  useGoogleLoginMutation,
  useMyInfoQuery,
  useLogoutMeMutation,
  useDeleteMyAccountMutation,
  useUserDetailsQuery,
  useUserConnectionsQuery,
  useSearchUsersQuery,
  useMentionSuggestionsQuery,
  useAllPostQuery,
  useFollowUserMutation,
  useAddCommentMutation,
  useAddPostMutation,
  useDeleteCommentMutation,
  useDeletePostMutation,
  useLikePostMutation,
  useRepostMutation,
  useSinglePostQuery,
  useUpdateProfileMutation,
  useEditPostMutation,
  useEditCommentMutation,
} = serviceApi;
