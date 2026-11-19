import { Link } from 'react-router-dom';
import { Button, EmptyState } from '../../components/ui';

export function NotFoundPage() {
    return (
        <EmptyState
            title="Страница не найдена"
            description="Возможно, ссылка устарела или страница была перемещена."
            actions={
                <Link to="/">
                    <Button variant="primary">На главную</Button>
                </Link>
            }
        />
    );
}
