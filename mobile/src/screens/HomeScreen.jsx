import { useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { usePackages } from '../api/packages';
import Button from '../components/Button';
import Card from '../components/Card';
import Choices from '../components/Choices';
import CoverImage from '../components/CoverImage';
import { useRefreshControl } from '../components/Page';
import { MessageState, QueryState } from '../components/States';
import { colors, text } from '../theme';
import { formatDuration, formatMoney } from '../utils/format';
import { PACKAGE_CATEGORY } from '../utils/labels';

const FILTERS = { '': 'Tất cả', ...PACKAGE_CATEGORY };

export default function HomeScreen({ navigation }) {
  const [category, setCategory] = useState('');
  const query = usePackages(category);
  const { fetchNextPage, hasNextPage, isFetching, isFetchingNextPage, isFetchNextPageError } = query;
  const refreshControl = useRefreshControl(query.refetch);

  return (
    <View style={styles.screen}>
      <View><Choices scroll label="Loại gói" options={FILTERS} value={category} onChange={setCategory} /></View>
      <QueryState query={query} empty={(
        <MessageState title="Chưa có gói chụp" message={category ? 'Chưa có gói nào thuộc loại này.' : 'Studio chưa mở bán gói nào.'}>
          <Button variant="secondary" onPress={() => query.refetch()} loading={isFetching}>Tải lại</Button>
        </MessageState>
      )}>
        {({ data }) => (
          <FlatList
            data={data}
            keyExtractor={(pkg) => pkg._id}
            refreshControl={refreshControl}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => <PackageCard pkg={item} onPress={() => navigation.navigate('Package', { id: item._id })} />}
            onEndReachedThreshold={0.5}
            onEndReached={() => hasNextPage && !isFetching && !isFetchNextPageError && fetchNextPage()}
            ListFooterComponent={isFetchNextPageError
              ? <Button variant="secondary" onPress={() => fetchNextPage()}>Tải thêm gói</Button>
              : isFetchingNextPage && <ActivityIndicator color={colors.ink} />}
          />
        )}
      </QueryState>
    </View>
  );
}

function PackageCard({ pkg, onPress }) {
  return (
    <Card onPress={onPress} style={styles.card}>
      <CoverImage image={pkg.coverImage} />
      <View style={styles.info}>
        <Text style={text.soft}>{PACKAGE_CATEGORY[pkg.category]}</Text>
        <Text style={text.heading}>{pkg.name}</Text>
        <Text style={text.body}>{`${formatDuration(pkg.durationMinutes)}, ${pkg.includedPhotos} ảnh chỉnh sửa`}</Text>
        <Text style={text.heading}>{formatMoney(pkg.price)}</Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { padding: 16, paddingTop: 4, gap: 14 },
  card: { padding: 0, gap: 0, overflow: 'hidden' },
  info: { padding: 14, gap: 4 },
});
